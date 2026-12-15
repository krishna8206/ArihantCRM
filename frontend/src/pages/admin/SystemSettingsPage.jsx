import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Mail, Plus, RotateCcw, Save, Send, X } from 'lucide-react';
import { Loader } from '../../components/common/Loader';
import { DEFAULT_CONFIG } from '../../config/constants';
import { useConfig } from '../../hooks/useConfig';
import { getSystemConfig, sendTestEmail, updateSystemConfig } from '../../services/adminService';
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
              <label className="form-label">Company Name</label>
              <input
                type="text"
                className="form-input"
                value={config.companyName || ''}
                onChange={(e) => setConfig({ ...config, companyName: e.target.value })}
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label">GST Number</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g., 24AABCA1234E1Z5"
                value={config.gstNumber || ''}
                onChange={(e) => setConfig({ ...config, gstNumber: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label className="form-label">Company Phone</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g., +91 98250 00000"
                value={config.companyPhone || ''}
                onChange={(e) => setConfig({ ...config, companyPhone: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label className="form-label">Company Email</label>
              <input
                type="email"
                className="form-input"
                placeholder="e.g., info@arihantengineering.com"
                value={config.companyEmail || ''}
                onChange={(e) => setConfig({ ...config, companyEmail: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label className="form-label">Website</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g., https://arihantengineering.com"
                value={config.companyWebsite || ''}
                onChange={(e) => setConfig({ ...config, companyWebsite: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label className="form-label">Stalled Lead Threshold (Hours)</label>
              <input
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
              <label className="form-label">Ledger Overdue Reminder (Days)</label>
              <input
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
              <label className="form-label">Company Address</label>
              <input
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
                <label className="form-label">SMTP Host</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="smtp.gmail.com"
                  value={config.emailSettings?.smtpHost || ''}
                  onChange={(e) => updateEmailField('smtpHost', e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label">SMTP Port</label>
                <input
                  type="number"
                  className="form-input"
                  placeholder="587"
                  value={config.emailSettings?.smtpPort || 587}
                  onChange={(e) => updateEmailField('smtpPort', e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label">SMTP Username / Email</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="yourname@gmail.com"
                  value={config.emailSettings?.smtpUser || ''}
                  onChange={(e) => updateEmailField('smtpUser', e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label">
                  SMTP Password / App Password
                  {config.emailSettings?.hasSmtpPassword ? ' (Saved — leave blank to keep)' : ''}
                </label>
                <input
                  type="password"
                  className="form-input"
                  placeholder={config.emailSettings?.hasSmtpPassword ? '••••••••••••' : 'Enter App Password'}
                  value={config.emailSettings?.smtpPass || ''}
                  onChange={(e) => updateEmailField('smtpPass', e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label">Sender Name</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder={config.companyName || 'Arihant Engineering Works'}
                  value={config.emailSettings?.fromName || ''}
                  onChange={(e) => updateEmailField('fromName', e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label">Sender From Email</label>
                <input
                  type="email"
                  className="form-input"
                  placeholder="yourname@gmail.com"
                  value={config.emailSettings?.fromAddress || ''}
                  onChange={(e) => updateEmailField('fromAddress', e.target.value)}
                />
              </div>
            </div>

            <div className="settings-test-email-row">
              <label className="settings-checkbox">
                <input
                  type="checkbox"
                  checked={Boolean(config.emailSettings?.smtpSecure)}
                  onChange={(e) => updateEmailField('smtpSecure', e.target.checked)}
                />
                <span>Use SSL/TLS (port 465)</span>
              </label>

              <div className="settings-test-email-controls">
                <input
                  type="email"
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
