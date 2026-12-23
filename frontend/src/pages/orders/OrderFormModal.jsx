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
    purchaseQuantity: 0,
    stockQuantity: 0,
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
        purchaseQuantity: initialOrder.purchaseQuantity ?? 0,
        stockQuantity: initialOrder.stockQuantity ?? 0,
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
        quantity: prefillData?.quantity ?? 1,
        purchaseQuantity: prefillData?.purchaseQuantity ?? 0,
        stockQuantity: prefillData?.stockQuantity ?? 0,
        unitPrice: prefillData?.unitPrice ?? 0,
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
        purchaseQuantity: Number(form.purchaseQuantity || 0),
        stockQuantity: Number(form.stockQuantity || 0),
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
              <label className="form-label" htmlFor="order-number">Order Number (Auto if blank)</label>
              <input
                id="order-number"
                name="orderNumber"
                type="text"
                className="form-input"
                value={form.orderNumber}
                onChange={(e) => setField('orderNumber', e.target.value)}
                placeholder="ORD-2026-0001"
              />
            </div>
          )}

          <div className="form-field">
            <label className="form-label" htmlFor="order-customer-name">Customer Name *</label>
            <input
              id="order-customer-name"
              name="customerName"
              type="text"
              className="form-input"
              value={form.customerName}
              onChange={(e) => setField('customerName', e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="order-company">Company Details</label>
            <input
              id="order-company"
              name="companyDetails"
              type="text"
              className="form-input"
              value={form.companyDetails}
              onChange={(e) => setField('companyDetails', e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="order-mobile">Customer Mobile *</label>
            <input
              id="order-mobile"
              name="mobileNumber"
              type="text"
              className="form-input"
              value={form.mobileNumber}
              onChange={(e) => setField('mobileNumber', e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="order-email">Customer Email</label>
            <input
              id="order-email"
              name="email"
              type="email"
              className="form-input"
              value={form.email}
              onChange={(e) => setField('email', e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="order-product">Product / Service *</label>
            <input
              id="order-product"
              name="productOrServiceDetails"
              type="text"
              className="form-input"
              value={form.productOrServiceDetails}
              onChange={(e) => setField('productOrServiceDetails', e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="order-quantity">Quantity *</label>
            <input
              id="order-quantity"
              name="quantity"
              type="number"
              min={0}
              className="form-input"
              value={form.quantity}
              onChange={(e) => setField('quantity', e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="order-purchase-qty">Purchase Qty (Optional)</label>
            <input
              id="order-purchase-qty"
              name="purchaseQuantity"
              type="number"
              min={0}
              className="form-input"
              value={form.purchaseQuantity}
              onChange={(e) => setField('purchaseQuantity', e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="order-stock-qty">Extra Stock Qty (Optional)</label>
            <input
              id="order-stock-qty"
              name="stockQuantity"
              type="number"
              min={0}
              className="form-input"
              value={form.stockQuantity}
              onChange={(e) => setField('stockQuantity', e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="order-unit-price">Unit Price (INR)</label>
            <input
              id="order-unit-price"
              name="unitPrice"
              type="number"
              min={0}
              step="0.01"
              className="form-input"
              value={form.unitPrice}
              onChange={(e) => setField('unitPrice', e.target.value)}
            />
          </div>

          <div className="form-field">
            <span className="form-label">Calculated Total</span>
            <div className="order-total-preview">{formatCurrency(computedTotal)}</div>
          </div>

          <div className="form-field">
            <span className="form-label">Assigned Vendor</span>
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
            <label className="form-label" htmlFor="order-delivery-date">Expected Delivery Date</label>
            <input
              id="order-delivery-date"
              name="expectedDeliveryDate"
              type="date"
              className="form-input"
              value={form.expectedDeliveryDate}
              onChange={(e) => setField('expectedDeliveryDate', e.target.value)}
            />
          </div>

          <div className="form-field">
            <span className="form-label">Order Status</span>
            <GlassSelect
              value={form.currentStatus}
              onChange={(val) => setField('currentStatus', val)}
              options={statuses}
            />
          </div>
        </div>

        <div className="form-grid">
          <div className="form-field">
            <label className="form-label" htmlFor="order-vendor-category">Vendor Activity Category</label>
            <input
              id="order-vendor-category"
              name="vendorActivityCategory"
              type="text"
              className="form-input"
              value={form.vendorActivityCategory}
              onChange={(e) => setField('vendorActivityCategory', e.target.value)}
              placeholder="e.g. Heat Treatment, Machining"
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="order-vendor-status">Vendor Order Status</label>
            <input
              id="order-vendor-status"
              name="vendorOrderStatus"
              type="text"
              className="form-input"
              value={form.vendorOrderStatus}
              onChange={(e) => setField('vendorOrderStatus', e.target.value)}
            />
          </div>
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor="order-address">Delivery Address</label>
          <input
            id="order-address"
            name="address"
            type="text"
            className="form-input"
            value={form.address}
            onChange={(e) => setField('address', e.target.value)}
          />
        </div>

        <div className="form-grid">
          <div className="form-field">
            <label className="form-label" htmlFor="order-description">Order Description</label>
            <textarea
              id="order-description"
              name="orderDescription"
              className="form-textarea"
              rows={2}
              value={form.orderDescription}
              onChange={(e) => setField('orderDescription', e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="order-remarks">Internal Remarks</label>
            <textarea
              id="order-remarks"
              name="internalRemarks"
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
