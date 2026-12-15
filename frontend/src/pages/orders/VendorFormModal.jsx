import { useEffect, useState } from 'react';
import { Modal } from '../../components/common/Modal';
import './VendorFormModal.css';

export function VendorFormModal({ isOpen, onClose, onSubmit, initialVendor = null }) {
  const isEdit = Boolean(initialVendor);
  const [form, setForm] = useState({
    vendorName: '',
    companyName: '',
    contactPerson: '',
    mobileNumber: '',
    email: '',
    address: '',
    activityCategory: 'General',
    remarks: '',
    isActive: true,
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialVendor) {
      setForm({
        vendorName: initialVendor.vendorName || '',
        companyName: initialVendor.companyName || '',
        contactPerson: initialVendor.contactPerson || '',
        mobileNumber: initialVendor.mobileNumber || '',
        email: initialVendor.email || '',
        address: initialVendor.address || '',
        activityCategory: initialVendor.activityCategory || 'General',
        remarks: initialVendor.remarks || '',
        isActive: initialVendor.isActive !== false,
      });
    } else {
      setForm({
        vendorName: '',
        companyName: '',
        contactPerson: '',
        mobileNumber: '',
        email: '',
        address: '',
        activityCategory: 'General',
        remarks: '',
        isActive: true,
      });
    }
  }, [isOpen, initialVendor]);

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onSubmit(form);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save vendor.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? `Edit Vendor — ${initialVendor.vendorName}` : 'Add Vendor'}
      size="md"
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" form="vendor-form" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Vendor'}
          </button>
        </>
      }
    >
      <form id="vendor-form" className="vendor-form" onSubmit={handleSubmit}>
        {error && <div className="alert-error">{error}</div>}

        <div className="form-grid">
          <div className="form-field">
            <label className="form-label">Vendor Name *</label>
            <input
              type="text"
              className="form-input"
              value={form.vendorName}
              onChange={(e) => setField('vendorName', e.target.value)}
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
            <label className="form-label">Contact Person</label>
            <input
              type="text"
              className="form-input"
              value={form.contactPerson}
              onChange={(e) => setField('contactPerson', e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label">Mobile Number *</label>
            <input
              type="text"
              className="form-input"
              value={form.mobileNumber}
              onChange={(e) => setField('mobileNumber', e.target.value)}
              required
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

          <div className="form-field">
            <label className="form-label">Activity Category</label>
            <input
              type="text"
              className="form-input"
              value={form.activityCategory}
              onChange={(e) => setField('activityCategory', e.target.value)}
              placeholder="e.g. Heat Treatment, Machining"
            />
          </div>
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

        <div className="form-grid">
          <div className="form-field">
            <label className="form-label">Remarks</label>
            <textarea
              className="form-textarea"
              rows={2}
              value={form.remarks}
              onChange={(e) => setField('remarks', e.target.value)}
            />
          </div>

          <div className="form-field vendor-status-field">
            <label className="form-label">Status</label>
            <label className="vendor-checkbox-label">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setField('isActive', e.target.checked)}
              />
              <span>Active Vendor</span>
            </label>
          </div>
        </div>
      </form>
    </Modal>
  );
}
