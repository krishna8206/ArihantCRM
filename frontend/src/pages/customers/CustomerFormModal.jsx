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
            <label className="form-label">Customer Name *</label>
            <input
              type="text"
              className="form-input"
              value={form.customerName}
              onChange={(e) => setField('customerName', e.target.value)}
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

          <div className="form-field customer-status-field">
            <label className="form-label">Status</label>
            <label className="customer-checkbox-label">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setField('isActive', e.target.checked)}
              />
              <span>Active Customer</span>
            </label>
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
