import { useEffect, useMemo, useState } from 'react';
import { Modal } from '../../components/common/Modal';
import { GlassSelect } from '../../components/common/GlassSelect';
import { useConfig } from '../../hooks/useConfig';
import { DEFAULT_VENDOR_CATEGORIES } from '../../config/constants';
import './VendorFormModal.css';

export function VendorFormModal({ isOpen, onClose, onSubmit, initialVendor = null }) {
  const { config } = useConfig();
  const vendorCategories = useMemo(
    () => (config.vendorCategories?.length ? config.vendorCategories : DEFAULT_VENDOR_CATEGORIES),
    [config.vendorCategories]
  );
  const categoryOptions = useMemo(() => {
    const existing = initialVendor?.activityCategory;
    if (existing && !vendorCategories.includes(existing)) {
      return [...vendorCategories, existing];
    }
    return vendorCategories;
  }, [vendorCategories, initialVendor]);

  const isEdit = Boolean(initialVendor);
  const [form, setForm] = useState({
    vendorName: '',
    companyName: '',
    contactPerson: '',
    mobileNumber: '',
    email: '',
    address: '',
    activityCategory: vendorCategories[0] || 'Raw Material',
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
        activityCategory: initialVendor.activityCategory || vendorCategories[0] || 'Raw Material',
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
        activityCategory: vendorCategories[0] || 'Raw Material',
        remarks: '',
        isActive: true,
      });
    }
  }, [isOpen, initialVendor, vendorCategories]);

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
            <label className="form-label" htmlFor="vendor-name">Vendor Name *</label>
            <input
              id="vendor-name"
              name="vendorName"
              type="text"
              className="form-input"
              value={form.vendorName}
              onChange={(e) => setField('vendorName', e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="vendor-company">Company Name</label>
            <input
              id="vendor-company"
              name="companyName"
              type="text"
              className="form-input"
              value={form.companyName}
              onChange={(e) => setField('companyName', e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="vendor-contact">Contact Person</label>
            <input
              id="vendor-contact"
              name="contactPerson"
              type="text"
              className="form-input"
              value={form.contactPerson}
              onChange={(e) => setField('contactPerson', e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="vendor-mobile">Mobile Number *</label>
            <input
              id="vendor-mobile"
              name="mobileNumber"
              type="text"
              className="form-input"
              value={form.mobileNumber}
              onChange={(e) => setField('mobileNumber', e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="vendor-email">Email Address</label>
            <input
              id="vendor-email"
              name="email"
              type="email"
              className="form-input"
              value={form.email}
              onChange={(e) => setField('email', e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label">Activity Category</label>
            <GlassSelect
              value={form.activityCategory}
              onChange={(val) => setField('activityCategory', val)}
              options={categoryOptions}
            />
          </div>
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor="vendor-address">Address</label>
          <input
            id="vendor-address"
            name="address"
            type="text"
            className="form-input"
            value={form.address}
            onChange={(e) => setField('address', e.target.value)}
          />
        </div>

        <div className="form-grid">
          <div className="form-field">
            <label className="form-label" htmlFor="vendor-remarks">Remarks</label>
            <textarea
              id="vendor-remarks"
              name="remarks"
              className="form-textarea"
              rows={2}
              value={form.remarks}
              onChange={(e) => setField('remarks', e.target.value)}
            />
          </div>

          <div className="form-field vendor-status-field">
            <span className="form-label">Status</span>
            <label className="vendor-checkbox-label" htmlFor="vendor-active">
              <input
                id="vendor-active"
                name="isActive"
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
