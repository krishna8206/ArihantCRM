import { useEffect, useState } from 'react';
import { Modal } from '../../components/common/Modal';
import './CustomerFormModal.css';

export function CustomerFormModal({ isOpen, onClose, onSubmit, initialCustomer = null }) {
  const isEdit = Boolean(initialCustomer);
  const [form, setForm] = useState({
    customerName: '',
    companyName: '',
    contactPerson: '',
    mobileNumber: '',
    email: '',
    address: '',
    remarks: '',
    isActive: true,
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialCustomer) {
      setForm({
        customerName: initialCustomer.customerName || '',
        companyName: initialCustomer.companyName || '',
        contactPerson: initialCustomer.contactPerson || '',
        mobileNumber: initialCustomer.mobileNumber || '',
        email: initialCustomer.email || '',
        address: initialCustomer.address || '',
        remarks: initialCustomer.remarks || '',
        isActive: initialCustomer.isActive !== false,
      });
    } else {
      setForm({
        customerName: '',
        companyName: '',
        contactPerson: '',
        mobileNumber: '',
        email: '',
        address: '',
        remarks: '',
        isActive: true,
      });
    }
  }, [isOpen, initialCustomer]);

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
      setError(err.response?.data?.message || 'Failed to save customer.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? `Edit Customer — ${initialCustomer.customerName}` : 'Add Customer'}
      size="md"
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button
            type="submit"
            form="customer-form"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Customer'}
          </button>
        </>
      }
    >
      <form id="customer-form" className="customer-form" onSubmit={handleSubmit}>
        {error && <div className="alert-error">{error}</div>}

        <div className="form-grid">
          <div className="form-field">
            <label className="form-label" htmlFor="customer-name">Customer Name *</label>
            <input
              id="customer-name"
              name="customerName"
              type="text"
              className="form-input"
              value={form.customerName}
              onChange={(e) => setField('customerName', e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="customer-company">Company Name</label>
            <input
              id="customer-company"
              name="companyName"
              type="text"
              className="form-input"
              value={form.companyName}
              onChange={(e) => setField('companyName', e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="customer-contact">Contact Person</label>
            <input
              id="customer-contact"
              name="contactPerson"
              type="text"
              className="form-input"
              value={form.contactPerson}
              onChange={(e) => setField('contactPerson', e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="customer-mobile">Mobile Number *</label>
            <input
              id="customer-mobile"
              name="mobileNumber"
              type="text"
              className="form-input"
              value={form.mobileNumber}
              onChange={(e) => setField('mobileNumber', e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="customer-email">Email Address</label>
            <input
              id="customer-email"
              name="email"
              type="email"
              className="form-input"
              value={form.email}
              onChange={(e) => setField('email', e.target.value)}
            />
          </div>

          <div className="form-field customer-status-field">
            <span className="form-label">Status</span>
            <label className="customer-checkbox-label" htmlFor="customer-active">
              <input
                id="customer-active"
                name="isActive"
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setField('isActive', e.target.checked)}
              />
              <span>Active Customer</span>
            </label>
          </div>
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor="customer-address">Address</label>
          <input
            id="customer-address"
            name="address"
            type="text"
            className="form-input"
            value={form.address}
            onChange={(e) => setField('address', e.target.value)}
          />
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor="customer-remarks">Remarks</label>
          <textarea
            id="customer-remarks"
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
