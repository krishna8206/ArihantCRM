const integrationConfig = require('../../config/integrations');
const logger = require('../../config/logger');

/**
 * Provider-agnostic WhatsApp adapter (Meta Cloud API default).
 */
async function sendWhatsAppMessage({ to, messageBody }) {
  const normalizedPhone = String(to || '').replace(/[^\d+]/g, '');

  if (!integrationConfig.whatsapp.isConfigured) {
    logger.warn('WhatsApp provider credentials not configured; recording simulated dispatch.');
    return {
      status: 'Queued',
      providerMessageId: `sim-wa-${Date.now()}`,
      simulated: true,
    };
  }

  const endpoint = `${integrationConfig.whatsapp.apiUrl}/${integrationConfig.whatsapp.phoneNumberId}/messages`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${integrationConfig.whatsapp.accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: normalizedPhone,
      type: 'text',
      text: { body: messageBody },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`WhatsApp API error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  return {
    status: 'Sent',
    providerMessageId: data.messages && data.messages[0] ? data.messages[0].id : '',
    simulated: false,
  };
}

module.exports = { sendWhatsAppMessage };
