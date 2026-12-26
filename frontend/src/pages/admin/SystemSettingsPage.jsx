import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Globe, Mail, Plus, RefreshCw, RotateCcw, Save, Send, X } from 'lucide-react';
import { Loader } from '../../components/common/Loader';
import { DEFAULT_CONFIG } from '../../config/constants';
import { useConfig } from '../../hooks/useConfig';
import {
  getSystemConfig,
  sendDailyReportNow,
  sendTestEmail,
  syncIndiaMartLeads,
  updateSystemConfig,
} from '../../services/adminService';
import './SystemSettingsPage.css';

function TagListEditor({ title, items = [], onChange, placeholder, allowReorder = true }) {
  const [draft, setDraft] = useState('');

  function handleAdd() {
    const trimmed = draft.trim();
    if (!trimmed || items.includes(trimmed)) return;
    onChange([...items, trimmed]);
    setDraft('');
  }

  function handleMove(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChange(next);
  }

  return (
    <div className="settings-list-box">
      <div className="settings-list-header">
        <h4>{title}</h4>
        <span className="settings-list-count">{items.length} items</span>
      </div>
      <div className="settings-tags">
        {items.map((item, idx) => (
          <span key={item} className="settings-tag">
            {allowReorder && idx > 0 && (
              <button
                type="button"
                className="settings-tag-move"
                onClick={() => handleMove(idx, -1)}
                title="Move earlier"
                aria-label={`Move ${item} left`}
              >
                <ArrowLeft size={11} />
              </button>
            )}
            <span>{item}</span>
            {allowReorder && idx < items.length - 1 && (
              <button
                type="button"
                className="settings-tag-move"
                onClick={() => handleMove(idx, 1)}
                title="Move later"
                aria-label={`Move ${item} right`}
              >
                <ArrowRight size={11} />
              </button>
            )}
            <button
              type="button"
              onClick={() => onChange(items.filter((i) => i !== item))}
              title="Remove"
              aria-label={`Remove ${item}`}
            >
              <X size={12} />
            </button>
          </span>
        ))}
      </div>
      <div className="settings-add-row">
        <input
          type="text"
          className="form-input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={placeholder}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAdd();
            }
          }}
        />
        <button type="button" className="btn btn-secondary btn-sm" onClick={handleAdd}>
          <Plus size={14} /> Add
        </button>
      </div>
    </div>
  );
}

export function SystemSettingsPage() {
  const { updateLocalConfig } = useConfig();
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingEmail, setTestingEmail] = useState(false);
  const [testEmailTo, setTestEmailTo] = useState('');
  const [syncingIm, setSyncingIm] = useState(false);
  const [sendingDaily, setSendingDaily] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const data = await getSystemConfig();
        setConfig({ ...DEFAULT_CONFIG, ...data });
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load system settings.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const updated = await updateSystemConfig({
        companyName: config.companyName,
        companyPhone: config.companyPhone || '',
        companyEmail: config.companyEmail || '',
        companyWebsite: config.companyWebsite || '',
        companyAddress: config.companyAddress || '',
        gstNumber: config.gstNumber || '',
        leadCategories: config.leadCategories,
        leadStages: config.leadStages,
        orderStatuses: config.orderStatuses,
        leadSources: config.leadSources,
        vendorCategories: config.vendorCategories,
        stalledLeadThresholdHours: Number(config.stalledLeadThresholdHours),
        ledgerOverdueReminderDays: Number(config.ledgerOverdueReminderDays),
        emailSettings: {
          smtpHost: config.emailSettings?.smtpHost || '',
          smtpPort: Number(config.emailSettings?.smtpPort) || 587,
          smtpSecure: Boolean(config.emailSettings?.smtpSecure),
          smtpUser: config.emailSettings?.smtpUser || '',
          smtpPass: config.emailSettings?.smtpPass || '',
          fromName: config.emailSettings?.fromName || '',
          fromAddress: config.emailSettings?.fromAddress || '',
        },
        indiamartSettings: {
          enabled: Boolean(config.indiamartSettings?.enabled),
          endpointUrl:
            config.indiamartSettings?.endpointUrl ||
            'https://mapi.indiamart.com/wservce/crm/crmListing/v2/',
          apiKey: config.indiamartSettings?.apiKey || '',
        },
        dailyReportSettings: {
          enabled: Boolean(config.dailyReportSettings?.enabled),
          recipients: String(
            Array.isArray(config.dailyReportSettings?.recipients)
              ? config.dailyReportSettings.recipients.join(', ')
              : config.dailyReportSettings?.recipients || ''
          )
            .split(',')
            .map((e) => e.trim())
            .filter(Boolean),
        },
      });
      const merged = { ...DEFAULT_CONFIG, ...updated };
      setConfig(merged);
      updateLocalConfig(merged);
      setMessage('Company configuration saved and applied across the CRM.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update system configuration.');
    } finally {
      setSaving(false);
    }
  }

  function updateEmailField(key, value) {
    setConfig((prev) => ({
      ...prev,
      emailSettings: {
        ...(prev.emailSettings || {}),
        [key]: value,
      },
    }));
  }

  function applyGmailPreset() {
    setConfig((prev) => ({
      ...prev,
      emailSettings: {
        ...(prev.emailSettings || {}),
        smtpHost: 'smtp.gmail.com',
        smtpPort: 587,
        smtpSecure: false,
        fromName: prev.emailSettings?.fromName || prev.companyName || 'Arihant Engineering Works',
      },
    }));
  }

  function updateImField(key, value) {
    setConfig((prev) => ({
      ...prev,
      indiamartSettings: {
        ...(prev.indiamartSettings || {}),
        [key]: value,
      },
    }));
  }

  function updateDailyField(key, value) {
    setConfig((prev) => ({
      ...prev,
      dailyReportSettings: {
        ...(prev.dailyReportSettings || {}),
        [key]: value,
      },
    }));
  }

  async function handleSendDailyNow() {
    setSendingDaily(true);
    setMessage('');
    setError('');
    try {
      const res = await sendDailyReportNow();
      setMessage(
        `Daily closing Excel report emailed to ${(res.recipients || []).join(', ') || 'Admin'}.`
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Failed to send daily report. Configure SMTP settings and recipients first.'
      );
    } finally {
      setSendingDaily(false);
    }
  }

  async function handleIndiaMartSync() {
    setSyncingIm(true);
    setMessage('');
    setError('');
    try {
      const res = await syncIndiaMartLeads();
      setMessage(
        `IndiaMART sync complete: fetched ${res.fetched}, imported ${res.imported}, skipped ${res.skipped}.`
      );
    } catch (err) {
      setError(
        err.response?.data?.message || 'IndiaMART sync failed. Save your API key first.'
      );
    } finally {
      setSyncingIm(false);
    }
  }

  async function handleSendTestEmail() {
    if (!testEmailTo.trim()) {
      setError('Enter a recipient email address to send a test email.');
      return;
    }
    setTestingEmail(true);
    setMessage('');
    setError('');
    try {
      await sendTestEmail(testEmailTo.trim());
      setMessage(`Test email sent successfully to ${testEmailTo.trim()}!`);
    } catch (err) {
      setError(err.response?.data?.message || 'Test email failed. Save valid SMTP settings first.');
    } finally {
      setTestingEmail(false);
    }
  }

  function handleResetDefaults() {
    setConfig((prev) => ({
      ...prev,
      leadCategories: [...DEFAULT_CONFIG.leadCategories],
      leadStages: [...DEFAULT_CONFIG.leadStages],
      orderStatuses: [...DEFAULT_CONFIG.orderStatuses],
      leadSources: [...DEFAULT_CONFIG.leadSources],
      vendorCategories: [...DEFAULT_CONFIG.vendorCategories],
      stalledLeadThresholdHours: DEFAULT_CONFIG.stalledLeadThresholdHours,
      ledgerOverdueReminderDays: DEFAULT_CONFIG.ledgerOverdueReminderDays,
    }));
    setMessage('Default lists restored in form. Click Save Configuration to apply.');
    setError('');
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Company Settings</h1>
          <p className="page-subtitle">
            Dynamically configure company branding, pipeline stages, categories, statuses, and thresholds.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="card">
          <Loader />
        </div>
      ) : (
        <form className="card settings-form" onSubmit={handleSave}>
          {message && <div className="alert-success">{message}</div>}
          {error && <div className="alert-error">{error}</div>}

          <div className="settings-section-title">Company Profile & Thresholds</div>
          <div className="form-grid">
            <div className="form-field">
              <label className="form-label" htmlFor="settings-company-name">Company Name</label>
              <input
                id="settings-company-name"
                name="companyName"
                type="text"
                className="form-input"
                value={config.companyName || ''}
                onChange={(e) => setConfig({ ...config, companyName: e.target.value })}
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="settings-gst">GST Number</label>
              <input
                id="settings-gst"
                name="gstNumber"
                type="text"
                className="form-input"
                placeholder="e.g., 24AABCA1234E1Z5"
                value={config.gstNumber || ''}
                onChange={(e) => setConfig({ ...config, gstNumber: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="settings-phone">Company Phone</label>
              <input
                id="settings-phone"
                name="companyPhone"
                type="text"
                className="form-input"
                placeholder="e.g., +91 98250 00000"
                value={config.companyPhone || ''}
                onChange={(e) => setConfig({ ...config, companyPhone: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="settings-email">Company Email</label>
              <input
                id="settings-email"
                name="companyEmail"
                type="email"
                className="form-input"
                placeholder="e.g., info@arihantengineering.com"
                value={config.companyEmail || ''}
                onChange={(e) => setConfig({ ...config, companyEmail: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="settings-website">Website</label>
              <input
                id="settings-website"
                name="companyWebsite"
                type="text"
                className="form-input"
                placeholder="e.g., https://arihantengineering.com"
                value={config.companyWebsite || ''}
                onChange={(e) => setConfig({ ...config, companyWebsite: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="settings-stalled-hours">Stalled Lead Threshold (Hours)</label>
              <input
                id="settings-stalled-hours"
                name="stalledLeadThresholdHours"
                type="number"
                className="form-input"
                min={1}
                max={720}
                value={config.stalledLeadThresholdHours || 72}
                onChange={(e) =>
                  setConfig({ ...config, stalledLeadThresholdHours: e.target.value })
                }
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="settings-overdue-days">Ledger Overdue Reminder (Days)</label>
              <input
                id="settings-overdue-days"
                name="ledgerOverdueReminderDays"
                type="number"
                className="form-input"
                min={1}
                max={365}
                value={config.ledgerOverdueReminderDays || 30}
                onChange={(e) =>
                  setConfig({ ...config, ledgerOverdueReminderDays: e.target.value })
                }
                required
              />
            </div>

            <div className="form-field form-field-wide">
              <label className="form-label" htmlFor="settings-address">Company Address</label>
              <input
                id="settings-address"
                name="companyAddress"
                type="text"
                className="form-input"
                placeholder="Factory / Office full address"
                value={config.companyAddress || ''}
                onChange={(e) => setConfig({ ...config, companyAddress: e.target.value })}
              />
            </div>
          </div>

          <TagListEditor
            title="Lead Categories"
            items={config.leadCategories || []}
            onChange={(leadCategories) => setConfig({ ...config, leadCategories })}
            placeholder="Add lead category..."
          />

          <TagListEditor
            title="Lead Pipeline Stages"
            items={config.leadStages || []}
            onChange={(leadStages) => setConfig({ ...config, leadStages })}
            placeholder="Add pipeline stage..."
          />

          <TagListEditor
            title="Order Statuses"
            items={config.orderStatuses || []}
            onChange={(orderStatuses) => setConfig({ ...config, orderStatuses })}
            placeholder="Add order status..."
          />

          <TagListEditor
            title="Lead Sources"
            items={config.leadSources || []}
            onChange={(leadSources) => setConfig({ ...config, leadSources })}
            placeholder="Add lead source..."
          />

          <TagListEditor
            title="Vendor Categories"
            items={config.vendorCategories || []}
            onChange={(vendorCategories) => setConfig({ ...config, vendorCategories })}
            placeholder="Add vendor category..."
          />

          <div className="settings-list-box">
            <div className="settings-list-header">
              <h4>
                <Mail size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                Email / SMTP Configuration
              </h4>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={applyGmailPreset}
              >
                Use Gmail Preset
              </button>
            </div>
            <p className="settings-hint">
              Configure real SMTP credentials (for Gmail, use your 16-character Google App Password).
              Save Configuration before testing.
            </p>
            <div className="form-grid">
              <div className="form-field">
                <label className="form-label" htmlFor="settings-smtp-host">SMTP Host</label>
                <input
                  id="settings-smtp-host"
                  name="smtpHost"
                  type="text"
                  className="form-input"
                  placeholder="smtp.gmail.com"
                  value={config.emailSettings?.smtpHost || ''}
                  onChange={(e) => updateEmailField('smtpHost', e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="settings-smtp-port">SMTP Port</label>
                <input
                  id="settings-smtp-port"
                  name="smtpPort"
                  type="number"
                  className="form-input"
                  placeholder="587"
                  value={config.emailSettings?.smtpPort || 587}
                  onChange={(e) => updateEmailField('smtpPort', e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="settings-smtp-user">SMTP Username / Email</label>
                <input
                  id="settings-smtp-user"
                  name="smtpUser"
                  type="text"
                  className="form-input"
                  placeholder="yourname@gmail.com"
                  value={config.emailSettings?.smtpUser || ''}
                  onChange={(e) => updateEmailField('smtpUser', e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="settings-smtp-pass">
                  SMTP Password / App Password
                  {config.emailSettings?.hasSmtpPassword ? ' (Saved — leave blank to keep)' : ''}
                </label>
                <input
                  id="settings-smtp-pass"
                  name="smtpPass"
                  type="password"
                  className="form-input"
                  placeholder={config.emailSettings?.hasSmtpPassword ? '••••••••••••' : 'Enter App Password'}
                  value={config.emailSettings?.smtpPass || ''}
                  onChange={(e) => updateEmailField('smtpPass', e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="settings-from-name">Sender Name</label>
                <input
                  id="settings-from-name"
                  name="fromName"
                  type="text"
                  className="form-input"
                  placeholder={config.companyName || 'Arihant Engineering Works'}
                  value={config.emailSettings?.fromName || ''}
                  onChange={(e) => updateEmailField('fromName', e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="settings-from-address">Sender From Email</label>
                <input
                  id="settings-from-address"
                  name="fromAddress"
                  type="email"
                  className="form-input"
                  placeholder="yourname@gmail.com"
                  value={config.emailSettings?.fromAddress || ''}
                  onChange={(e) => updateEmailField('fromAddress', e.target.value)}
                />
              </div>
            </div>

            <div className="settings-test-email-row">
              <label className="settings-checkbox" htmlFor="settings-smtp-secure">
                <input
                  id="settings-smtp-secure"
                  name="smtpSecure"
                  type="checkbox"
                  checked={Boolean(config.emailSettings?.smtpSecure)}
                  onChange={(e) => updateEmailField('smtpSecure', e.target.checked)}
                />
                <span>Use SSL/TLS (port 465)</span>
              </label>

              <div className="settings-test-email-controls">
                <input
                  id="settings-test-email"
                  name="testEmailTo"
                  type="email"
                  aria-label="Recipient email for test"
                  className="form-input"
                  placeholder="Enter email to send test..."
                  value={testEmailTo}
                  onChange={(e) => setTestEmailTo(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleSendTestEmail}
                  disabled={testingEmail}
                >
                  <Send size={13} /> {testingEmail ? 'Sending...' : 'Send Test Email'}
                </button>
              </div>
            </div>
          </div>

          <div className="settings-list-box">
            <div className="settings-list-header">
              <h4>
                <Globe size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                IndiaMART Lead Auto-Sync
              </h4>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleIndiaMartSync}
                disabled={syncingIm}
              >
                <RefreshCw size={13} /> {syncingIm ? 'Syncing...' : 'Sync Now'}
              </button>
            </div>
            <p className="settings-hint">
              Paste your IndiaMART CRM Pull API key to auto-fetch enquiries hourly into Leads &amp;
              Customer Directory (duplicates are skipped automatically).
            </p>
            <div className="form-grid">
              <div className="form-field">
                <label className="form-label" htmlFor="settings-im-apikey">
                  IndiaMART CRM API Key
                  {config.indiamartSettings?.hasApiKey ? ' (Saved — leave blank to keep)' : ''}
                </label>
                <input
                  id="settings-im-apikey"
                  name="indiamartApiKey"
                  type="password"
                  className="form-input"
                  placeholder={config.indiamartSettings?.hasApiKey ? '••••••••••••' : 'Enter IndiaMART API Key'}
                  value={config.indiamartSettings?.apiKey || ''}
                  onChange={(e) => updateImField('apiKey', e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="settings-im-url">API Endpoint URL</label>
                <input
                  id="settings-im-url"
                  name="indiamartEndpointUrl"
                  type="text"
                  className="form-input"
                  value={
                    config.indiamartSettings?.endpointUrl ||
                    'https://mapi.indiamart.com/wservce/crm/crmListing/v2/'
                  }
                  onChange={(e) => updateImField('endpointUrl', e.target.value)}
                />
              </div>
            </div>

            <div className="settings-test-email-row">
              <label className="settings-checkbox" htmlFor="settings-im-enabled">
                <input
                  id="settings-im-enabled"
                  name="indiamartEnabled"
                  type="checkbox"
                  checked={Boolean(config.indiamartSettings?.enabled)}
                  onChange={(e) => updateImField('enabled', e.target.checked)}
                />
                <span>Enable automatic hourly sync</span>
              </label>
              {config.indiamartSettings?.lastSyncedAt && (
                <span className="settings-hint" style={{ margin: 0 }}>
                  Last synced: {new Date(config.indiamartSettings.lastSyncedAt).toLocaleString()} (
                  {config.indiamartSettings.lastSyncCount || 0} imported)
                </span>
              )}
            </div>
          </div>

          <div className="settings-list-box">
            <div className="settings-list-header">
              <h4>
                <Mail size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                Automated 9:00 PM Daily Closing Excel Report
              </h4>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleSendDailyNow}
                disabled={sendingDaily}
              >
                <Send size={13} /> {sendingDaily ? 'Sending...' : 'Send Daily Report Now'}
              </button>
            </div>
            <p className="settings-hint">
              Automatically emails a multi-sheet Excel closing snapshot (Daily Summary, Daily
              Activity across all users, Open Leads by Stage, and Open Orders &amp; Purchases) every
              day at 9:00 PM IST.
            </p>
            <div className="form-field">
              <label className="form-label" htmlFor="settings-daily-recipients">
                Recipient Emails (comma-separated; defaults to active Admin emails if blank)
              </label>
              <input
                id="settings-daily-recipients"
                name="dailyReportRecipients"
                type="text"
                className="form-input"
                placeholder="owner@arihantengineering.com, manager@arihantengineering.com"
                value={
                  Array.isArray(config.dailyReportSettings?.recipients)
                    ? config.dailyReportSettings.recipients.join(', ')
                    : config.dailyReportSettings?.recipients || ''
                }
                onChange={(e) => updateDailyField('recipients', e.target.value)}
              />
            </div>
            <div className="settings-test-email-row" style={{ marginTop: 8 }}>
              <label className="settings-checkbox" htmlFor="settings-daily-enabled">
                <input
                  id="settings-daily-enabled"
                  name="dailyReportEnabled"
                  type="checkbox"
                  checked={Boolean(config.dailyReportSettings?.enabled)}
                  onChange={(e) => updateDailyField('enabled', e.target.checked)}
                />
                <span>Enable automatic 9:00 PM IST daily closing email</span>
              </label>
              {config.dailyReportSettings?.lastSentAt && (
                <span className="settings-hint" style={{ margin: 0 }}>
                  Last sent: {new Date(config.dailyReportSettings.lastSentAt).toLocaleString()}
                </span>
              )}
            </div>
          </div>

          <div className="settings-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleResetDefaults}
              disabled={saving}
            >
              <RotateCcw size={15} /> Reset Lists to Default
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={15} /> {saving ? 'Saving...' : 'Save Configuration'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
