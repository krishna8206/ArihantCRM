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

  function handleVendorSelect(vendorId) {
    const selected = vendors.find((v) => v._id === vendorId);
    setForm((prev) => ({
      ...prev,
      linkedVendor: vendorId,
      accountName: prev.accountName || selected?.vendorName || '',
      companyName: prev.companyName || selected?.companyName || '',
      mobileNumber: prev.mobileNumber || selected?.mobileNumber || '',
      email: prev.email || selected?.email || '',
      address: prev.address || selected?.address || '',
    }));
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
            <label className="form-label" htmlFor="ledger-account-name">Account Name *</label>
            <input
              id="ledger-account-name"
              name="accountName"
              type="text"
              className="form-input"
              value={form.accountName}
              onChange={(e) => setField('accountName', e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="ledger-company-name">Company Name</label>
            <input
              id="ledger-company-name"
              name="companyName"
              type="text"
              className="form-input"
              value={form.companyName}
              onChange={(e) => setField('companyName', e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="ledger-mobile">Mobile Number</label>
            <input
              id="ledger-mobile"
              name="mobileNumber"
              type="text"
              className="form-input"
              value={form.mobileNumber}
              onChange={(e) => setField('mobileNumber', e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="ledger-email">Email Address</label>
            <input
              id="ledger-email"
              name="email"
              type="email"
              className="form-input"
              value={form.email}
              onChange={(e) => setField('email', e.target.value)}
            />
          </div>

          {!isEdit && (
            <div className="form-field">
              <label className="form-label" htmlFor="ledger-opening-balance">Opening Balance (INR)</label>
              <input
                id="ledger-opening-balance"
                name="openingBalance"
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
                onChange={handleVendorSelect}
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
              <span className="form-label">Status</span>
              <label className="ledger-checkbox-label" htmlFor="ledger-active">
                <input
                  id="ledger-active"
                  name="isActive"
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
          <label className="form-label" htmlFor="ledger-address">Address</label>
          <input
            id="ledger-address"
            name="address"
            type="text"
            className="form-input"
            value={form.address}
            onChange={(e) => setField('address', e.target.value)}
          />
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor="ledger-remarks">Remarks</label>
          <textarea
            id="ledger-remarks"
            name="remarks"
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
