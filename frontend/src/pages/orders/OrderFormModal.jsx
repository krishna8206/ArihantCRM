import { useEffect, useState } from 'react';
import { Modal } from '../../components/common/Modal';
import { GlassSelect } from '../../components/common/GlassSelect';
import { DEFAULT_ORDER_STATUSES } from '../../config/constants';
import { formatCurrency } from '../../utils/formatters';
import './OrderFormModal.css';

export function OrderFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialOrder = null,
  prefillData = null,
  vendors = [],
  statuses = DEFAULT_ORDER_STATUSES,
}) {
  const isEdit = Boolean(initialOrder);
  const [form, setForm] = useState({
    orderNumber: '',
    customerName: '',
    companyDetails: '',
    mobileNumber: '',
    email: '',
    address: '',
    productOrServiceDetails: '',
    quantity: 1,
    unitPrice: 0,
    orderDescription: '',
    assignedVendor: '',
    vendorOrderStatus: '',
    vendorActivityCategory: '',
    expectedDeliveryDate: '',
    currentStatus: statuses[0] || 'New Order',
    internalRemarks: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialOrder) {
      setForm({
        orderNumber: initialOrder.orderNumber || '',
        customerName: initialOrder.customerName || '',
        companyDetails: initialOrder.companyDetails || '',
        mobileNumber: initialOrder.contactInformation?.mobileNumber || '',
        email: initialOrder.contactInformation?.email || '',
        address: initialOrder.contactInformation?.address || '',
        productOrServiceDetails: initialOrder.productOrServiceDetails || '',
        quantity: initialOrder.quantity ?? 1,
        unitPrice: initialOrder.pricingInformation?.unitPrice ?? 0,
        orderDescription: initialOrder.orderDescription || '',
        assignedVendor: initialOrder.assignedVendor?._id || initialOrder.assignedVendor || '',
        vendorOrderStatus: initialOrder.vendorOrderStatus || '',
        vendorActivityCategory: initialOrder.vendorActivityCategory || '',
        expectedDeliveryDate: initialOrder.expectedDeliveryDate
          ? new Date(initialOrder.expectedDeliveryDate).toISOString().split('T')[0]
          : '',
        currentStatus: initialOrder.currentStatus || statuses[0] || 'New Order',
        internalRemarks: initialOrder.internalRemarks || '',
      });
    } else {
      setForm({
        orderNumber: '',
        customerName: prefillData?.customerName || '',
        companyDetails: prefillData?.companyDetails || '',
        mobileNumber: prefillData?.mobileNumber || '',
        email: prefillData?.email || '',
        address: prefillData?.address || '',
        productOrServiceDetails: prefillData?.productOrServiceDetails || '',
        quantity: 1,
        unitPrice: 0,
        orderDescription: prefillData?.orderDescription || '',
        assignedVendor: '',
        vendorOrderStatus: '',
        vendorActivityCategory: '',
        expectedDeliveryDate: '',
        currentStatus: statuses[0] || 'New Order',
        internalRemarks: prefillData?.internalRemarks || '',
      });
    }
  }, [isOpen, initialOrder, prefillData, statuses]);

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  const computedTotal = Number(form.quantity || 0) * Number(form.unitPrice || 0);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = {
        customerName: form.customerName,
        companyDetails: form.companyDetails,
        contactInformation: {
          mobileNumber: form.mobileNumber,
          email: form.email,
          address: form.address,
        },
        productOrServiceDetails: form.productOrServiceDetails,
        quantity: Number(form.quantity),
        pricingInformation: {
          unitPrice: Number(form.unitPrice || 0),
          totalAmount: Number(computedTotal.toFixed(2)),
          currency: 'INR',
        },
        orderDescription: form.orderDescription,
        assignedVendor: form.assignedVendor || null,
        vendorOrderStatus: form.vendorOrderStatus,
        vendorActivityCategory: form.vendorActivityCategory,
        expectedDeliveryDate: form.expectedDeliveryDate || null,
        currentStatus: form.currentStatus,
        internalRemarks: form.internalRemarks,
      };
      if (!isEdit && form.orderNumber.trim()) {
        payload.orderNumber = form.orderNumber.trim();
      }
      await onSubmit(payload);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save order.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? `Edit Order — ${initialOrder.orderNumber}` : 'Create Customer Order'}
      size="lg"
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" form="order-form" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Order'}
          </button>
        </>
      }
    >
      <form id="order-form" className="order-form" onSubmit={handleSubmit}>
        {error && <div className="alert-error">{error}</div>}

        <div className="form-grid">
          {!isEdit && (
            <div className="form-field">
              <label className="form-label">Order Number (Auto if blank)</label>
              <input
                type="text"
                className="form-input"
                value={form.orderNumber}
                onChange={(e) => setField('orderNumber', e.target.value)}
                placeholder="ORD-2026-0001"
              />
            </div>
          )}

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
            <label className="form-label">Company Details</label>
            <input
              type="text"
              className="form-input"
              value={form.companyDetails}
              onChange={(e) => setField('companyDetails', e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label">Customer Mobile *</label>
            <input
              type="text"
              className="form-input"
              value={form.mobileNumber}
              onChange={(e) => setField('mobileNumber', e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label">Customer Email</label>
            <input
              type="email"
              className="form-input"
              value={form.email}
              onChange={(e) => setField('email', e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label">Product / Service *</label>
            <input
              type="text"
              className="form-input"
              value={form.productOrServiceDetails}
              onChange={(e) => setField('productOrServiceDetails', e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label">Quantity *</label>
            <input
              type="number"
              min={0}
              className="form-input"
              value={form.quantity}
              onChange={(e) => setField('quantity', e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label">Unit Price (INR)</label>
            <input
              type="number"
              min={0}
              step="0.01"
              className="form-input"
              value={form.unitPrice}
              onChange={(e) => setField('unitPrice', e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label">Calculated Total</label>
            <div className="order-total-preview">{formatCurrency(computedTotal)}</div>
          </div>

          <div className="form-field">
            <label className="form-label">Assigned Vendor</label>
            <GlassSelect
              value={form.assignedVendor}
              onChange={(val) => setField('assignedVendor', val)}
              placeholder="No Vendor Assigned"
              options={[
                { value: '', label: 'No Vendor Assigned' },
                ...vendors.map((v) => ({ value: v._id, label: v.vendorName })),
              ]}
            />
          </div>

          <div className="form-field">
            <label className="form-label">Expected Delivery Date</label>
            <input
              type="date"
              className="form-input"
              value={form.expectedDeliveryDate}
              onChange={(e) => setField('expectedDeliveryDate', e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label">Order Status</label>
            <GlassSelect
              value={form.currentStatus}
              onChange={(val) => setField('currentStatus', val)}
              options={statuses}
            />
          </div>
        </div>

        <div className="form-grid">
          <div className="form-field">
            <label className="form-label">Vendor Activity Category</label>
            <input
              type="text"
              className="form-input"
              value={form.vendorActivityCategory}
              onChange={(e) => setField('vendorActivityCategory', e.target.value)}
              placeholder="e.g. Heat Treatment, Machining"
            />
          </div>

          <div className="form-field">
            <label className="form-label">Vendor Order Status</label>
            <input
              type="text"
              className="form-input"
              value={form.vendorOrderStatus}
              onChange={(e) => setField('vendorOrderStatus', e.target.value)}
            />
          </div>
        </div>

        <div className="form-field">
          <label className="form-label">Delivery Address</label>
          <input
            type="text"
            className="form-input"
            value={form.address}
            onChange={(e) => setField('address', e.target.value)}
          />
        </div>

        <div className="form-grid">
          <div className="form-field">
            <label className="form-label">Order Description</label>
            <textarea
              className="form-textarea"
              rows={2}
              value={form.orderDescription}
              onChange={(e) => setField('orderDescription', e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label">Internal Remarks</label>
            <textarea
              className="form-textarea"
              rows={2}
              value={form.internalRemarks}
              onChange={(e) => setField('internalRemarks', e.target.value)}
            />
          </div>
        </div>
      </form>
    </Modal>
  );
}
