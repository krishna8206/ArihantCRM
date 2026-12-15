import { useEffect, useState } from 'react';
import { Modal } from '../../components/common/Modal';
import { GlassSelect } from '../../components/common/GlassSelect';
import './LedgerAccountModal.css';

export function LedgerAccountModal({
  isOpen,
  onClose,
  onSubmit,
  initialAccount = null,
  vendors = [],
}) {
  const isEdit = Boolean(initialAccount);
  const [form, setForm] = useState({
    accountType: 'Customer',
    accountName: '',
    companyName: '',
    mobileNumber: '',
    email: '',
    address: '',
    linkedVendor: '',
    openingBalance: 0,
    remarks: '',
    isActive: true,
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialAccount) {
      setForm({
        accountType: initialAccount.accountType || 'Customer',
        accountName: initialAccount.accountName || '',
        companyName: initialAccount.companyName || '',
        mobileNumber: initialAccount.mobileNumber || '',
        email: initialAccount.email || '',
        address: initialAccount.address || '',
        linkedVendor: initialAccount.linkedVendor?._id || initialAccount.linkedVendor || '',
        openingBalance: initialAccount.openingBalance ?? 0,
        remarks: initialAccount.remarks || '',
        isActive: initialAccount.isActive !== false,
      });
    } else {
      setForm({
        accountType: 'Customer',
        accountName: '',
        companyName: '',
        mobileNumber: '',
        email: '',
        address: '',
        linkedVendor: '',
        openingBalance: 0,
        remarks: '',
        isActive: true,
      });
    }
  }, [isOpen, initialAccount]);

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = isEdit
        ? {
            accountName: form.accountName,
            companyName: form.companyName,
            mobileNumber: form.mobileNumber,
            email: form.email,
            address: form.address,
            remarks: form.remarks,
            isActive: form.isActive,
          }
        : {
            accountType: form.accountType,
            accountName: form.accountName,
            companyName: form.companyName,
            mobileNumber: form.mobileNumber,
            email: form.email,
            address: form.address,
            linkedVendor: form.accountType === 'Vendor' && form.linkedVendor ? form.linkedVendor : null,
            openingBalance: Number(form.openingBalance || 0),
            remarks: form.remarks,
          };
      await onSubmit(payload);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save ledger account.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? `Edit Account — ${initialAccount.accountName}` : 'Create Ledger Account'}
      size="md"
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button
            type="submit"
            form="ledger-account-form"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Account'}
          </button>
        </>
      }
    >
      <form id="ledger-account-form" className="ledger-account-form" onSubmit={handleSubmit}>
        {error && <div className="alert-error">{error}</div>}

        <div className="form-grid">
          {!isEdit && (
            <div className="form-field">
              <label className="form-label">Account Type *</label>
              <GlassSelect
                value={form.accountType}
                onChange={(val) => setField('accountType', val)}
                options={['Customer', 'Vendor']}
              />
            </div>
          )}

          <div className="form-field">
            <label className="form-label">Account Name *</label>
            <input
              type="text"
              className="form-input"
              value={form.accountName}
              onChange={(e) => setField('accountName', e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label">Company Name</label>
            <input
              type="text"
              className="form-input"
              value={form.companyName}
              onChange={(e) => setField('companyName', e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label">Mobile Number</label>
            <input
              type="text"
              className="form-input"
              value={form.mobileNumber}
              onChange={(e) => setField('mobileNumber', e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className="form-input"
              value={form.email}
              onChange={(e) => setField('email', e.target.value)}
            />
          </div>

          {!isEdit && (
            <div className="form-field">
              <label className="form-label">Opening Balance (INR)</label>
              <input
                type="number"
                step="0.01"
                className="form-input"
                value={form.openingBalance}
                onChange={(e) => setField('openingBalance', e.target.value)}
              />
            </div>
          )}

          {!isEdit && form.accountType === 'Vendor' && (
            <div className="form-field">
              <label className="form-label">Link Vendor (Optional)</label>
              <GlassSelect
                value={form.linkedVendor}
                onChange={(val) => setField('linkedVendor', val)}
                placeholder="No Linked Vendor"
                options={[
                  { value: '', label: 'No Linked Vendor' },
                  ...vendors.map((v) => ({ value: v._id, label: v.vendorName })),
                ]}
              />
            </div>
          )}

          {isEdit && (
            <div className="form-field ledger-status-field">
              <label className="form-label">Status</label>
              <label className="ledger-checkbox-label">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setField('isActive', e.target.checked)}
                />
                <span>Active Account</span>
              </label>
            </div>
          )}
        </div>

        <div className="form-field">
          <label className="form-label">Address</label>
          <input
            type="text"
            className="form-input"
            value={form.address}
            onChange={(e) => setField('address', e.target.value)}
          />
        </div>

        <div className="form-field">
          <label className="form-label">Remarks</label>
          <textarea
            className="form-textarea"
            rows={2}
            value={form.remarks}
            onChange={(e) => setField('remarks', e.target.value)}
          />
        </div>
      </form>
    </Modal>
  );
}
