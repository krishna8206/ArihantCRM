const nodemailer = require('nodemailer');
const SystemConfig = require('../../models/SystemConfig.model');
const integrationConfig = require('../../config/integrations');
const logger = require('../../config/logger');

function escapeHtml(text = '') {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildHtmlBody({ companyName, companyPhone, companyEmail, companyAddress, subject, messageBody }) {
  const safeCompany = escapeHtml(companyName || 'Arihant Engineering Works');
  const safeSubject = escapeHtml(subject || 'Notification');
  const safeBody = escapeHtml(messageBody || '').replace(/\n/g, '<br/>');
  const footerParts = [companyPhone, companyEmail, companyAddress].filter(Boolean).map(escapeHtml);

  return `
    <div style="font-family: Arial, Helvetica, sans-serif; max-width: 620px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden;">
      <div style="background: #1e3a5f; color: #ffffff; padding: 16px 22px;">
        <h2 style="margin: 0; font-size: 18px;">${safeCompany}</h2>
      </div>
      <div style="padding: 22px; color: #1e293b; font-size: 14px; line-height: 1.6;">
        <p style="margin: 0 0 12px; font-weight: 600; color: #0f172a;">${safeSubject}</p>
        <div>${safeBody}</div>
      </div>
      ${
        footerParts.length
          ? `<div style="background: #f8fafc; padding: 12px 22px; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0;">${footerParts.join(' • ')}</div>`
          : ''
      }
    </div>
  `;
}

async function resolveMailSettings() {
  const cfg = await SystemConfig.findOne({ singletonKey: 'GLOBAL' }).lean();
  const dbEmail = cfg?.emailSettings || {};

  const dbConfigured = Boolean(
    dbEmail.smtpHost &&
      dbEmail.smtpUser &&
      dbEmail.smtpPass &&
      !String(dbEmail.smtpHost).includes('example.com') &&
      !String(dbEmail.smtpPass).includes('replace-with')
  );

  if (dbConfigured) {
    return {
      isConfigured: true,
      host: dbEmail.smtpHost,
      port: Number(dbEmail.smtpPort) || 587,
      secure: Boolean(dbEmail.smtpSecure),
      user: dbEmail.smtpUser,
      pass: dbEmail.smtpPass,
      fromName: dbEmail.fromName || cfg?.companyName || 'Arihant Engineering Works',
      fromAddress: dbEmail.fromAddress || dbEmail.smtpUser,
      company: cfg,
    };
  }

  if (integrationConfig.email.isConfigured) {
    return {
      isConfigured: true,
      host: integrationConfig.email.host,
      port: integrationConfig.email.port,
      secure: integrationConfig.email.secure,
      user: integrationConfig.email.user,
      pass: integrationConfig.email.pass,
      fromName: integrationConfig.email.fromName || cfg?.companyName || 'Arihant Engineering Works',
      fromAddress: integrationConfig.email.fromAddress || integrationConfig.email.user,
      company: cfg,
    };
  }

  return { isConfigured: false, company: cfg };
}

async function sendEmailMessage({
  to,
  subject,
  messageBody,
  attachments = [],
  throwOnUnconfigured = false,
}) {
  const settings = await resolveMailSettings();
  if (!settings.isConfigured) {
    const reason = 'SMTP credentials are not configured in Company Settings.';
    if (throwOnUnconfigured) {
      throw new Error(reason);
    }
    logger.warn('Email SMTP credentials not configured; recording simulated dispatch.');
    return {
      status: 'Queued',
      providerMessageId: `sim-email-${Date.now()}`,
      errorReason: reason,
      simulated: true,
    };
  }

  const mailer = nodemailer.createTransport({
    host: settings.host,
    port: settings.port,
    secure: settings.secure,
    auth: {
      user: settings.user,
      pass: settings.pass,
    },
  });

  const companyName = settings.company?.companyName || settings.fromName;
  const mailSubject = subject || `Notification from ${companyName}`;
  const html = buildHtmlBody({
    companyName,
    companyPhone: settings.company?.companyPhone,
    companyEmail: settings.company?.companyEmail,
    companyAddress: settings.company?.companyAddress,
    subject: mailSubject,
    messageBody,
  });

  const info = await mailer.sendMail({
    from: `"${settings.fromName}" <${settings.fromAddress}>`,
    replyTo: settings.company?.companyEmail || settings.fromAddress,
    to,
    subject: mailSubject,
    text: messageBody,
    html,
    attachments: Array.isArray(attachments) && attachments.length > 0 ? attachments : undefined,
  });

  return {
    status: 'Sent',
    providerMessageId: info.messageId || '',
    simulated: false,
  };
}

module.exports = { sendEmailMessage };
