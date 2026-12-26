import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Modal } from '../../components/common/Modal';
import { GlassSelect } from '../../components/common/GlassSelect';
import { DEFAULT_ORDER_STATUSES } from '../../config/constants';
import { listCustomers } from '../../services/customerService';
import { formatCurrency } from '../../utils/formatters';
import './OrderFormModal.css';

const ITEM_STAGE_OPTIONS = ['Pending', 'In Stock', 'Assigned to Vendor', 'Ordered', 'Completed'];
const UOM_SUGGESTIONS = ['Nos', 'Pcs', 'Kg', 'Box', 'Set', 'Mtr', 'Ltr', 'Roll'];
const EMPTY_ORDER_ITEM = { itemName: '', quantity: 1, uom: 'Nos', rate: '', stage: 'Pending' };

function getItemStageClass(stage) {
  const s = String(stage || '').toLowerCase();
  if (s === 'in stock' || s === 'completed') return 'order-item-stage-green';
  if (s.includes('vendor')) return 'order-item-stage-amber';
  if (s === 'ordered') return 'order-item-stage-blue';
  return 'order-item-stage-neutral';
}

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
  const [customers, setCustomers] = useState([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [form, setForm] = useState({
    orderNumber: '',
    customerName: '',
    companyDetails: '',
    mobileNumber: '',
    email: '',
    address: '',
    items: [{ ...EMPTY_ORDER_ITEM }],
    purchaseQuantity: 0,
    stockQuantity: 0,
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
    setSelectedCustomerId('');
    if (!isEdit) {
      listCustomers({ limit: 200 })
        .then((res) => setCustomers(res.data || []))
        .catch(() => setCustomers([]));
    }
    if (initialOrder) {
      const existingItems =
        Array.isArray(initialOrder.items) && initialOrder.items.length > 0
          ? initialOrder.items.map((item) => ({
              itemName: item.itemName || '',
              quantity: item.quantity ?? 1,
              uom: item.uom || 'Nos',
              rate: item.rate ?? '',
              stage: item.stage || 'Pending',
            }))
          : initialOrder.productOrServiceDetails
            ? [
                {
                  itemName: initialOrder.productOrServiceDetails,
                  quantity: initialOrder.quantity ?? 1,
                  uom: 'Nos',
                  rate: initialOrder.pricingInformation?.unitPrice ?? '',
                  stage: 'Pending',
                },
              ]
            : [{ ...EMPTY_ORDER_ITEM }];

      setForm({
        orderNumber: initialOrder.orderNumber || '',
        customerName: initialOrder.customerName || '',
        companyDetails: initialOrder.companyDetails || '',
        mobileNumber: initialOrder.contactInformation?.mobileNumber || '',
        email: initialOrder.contactInformation?.email || '',
        address: initialOrder.contactInformation?.address || '',
        items: existingItems,
        purchaseQuantity: initialOrder.purchaseQuantity ?? 0,
        stockQuantity: initialOrder.stockQuantity ?? 0,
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
      const prefillItems = prefillData?.productOrServiceDetails
        ? [
            {
              itemName: prefillData.productOrServiceDetails,
              quantity: prefillData.quantity ?? 1,
              uom: 'Nos',
              rate: prefillData.unitPrice ?? '',
              stage: 'Pending',
            },
          ]
        : [{ ...EMPTY_ORDER_ITEM }];

      setForm({
        orderNumber: '',
        customerName: prefillData?.customerName || '',
        companyDetails: prefillData?.companyDetails || '',
        mobileNumber: prefillData?.mobileNumber || '',
        email: prefillData?.email || '',
        address: prefillData?.address || '',
        items: prefillItems,
        purchaseQuantity: prefillData?.purchaseQuantity ?? 0,
        stockQuantity: prefillData?.stockQuantity ?? 0,
        orderDescription: prefillData?.orderDescription || '',
        assignedVendor: '',
        vendorOrderStatus: '',
        vendorActivityCategory: '',
        expectedDeliveryDate: '',
        currentStatus: prefillData?.currentStatus || statuses[0] || 'New Order',
        internalRemarks: prefillData?.internalRemarks || '',
      });
    }
  }, [isOpen, isEdit, initialOrder, prefillData, statuses]);

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function handleCustomerAutoFill(customerId) {
    setSelectedCustomerId(customerId);
    const chosen = customers.find((c) => c._id === customerId);
    if (!chosen) return;
    setForm((prev) => ({
      ...prev,
      companyDetails: chosen.companyName || chosen.customerName || prev.companyDetails,
      customerName: chosen.contactPerson || chosen.customerName || prev.customerName,
      mobileNumber: chosen.mobileNumber || prev.mobileNumber,
      email: chosen.email || prev.email,
      address: chosen.address || prev.address,
    }));
  }

  function updateItem(index, key, value) {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((item, i) => (i === index ? { ...item, [key]: value } : item)),
    }));
  }

  function addItemRows(count = 1) {
    setForm((prev) => ({
      ...prev,
      items: [...prev.items, ...Array.from({ length: count }, () => ({ ...EMPTY_ORDER_ITEM }))],
    }));
  }

  function removeItemRow(index) {
    setForm((prev) => {
      if (prev.items.length <= 1) {
        return { ...prev, items: [{ ...EMPTY_ORDER_ITEM }] };
      }
      return { ...prev, items: prev.items.filter((_, i) => i !== index) };
    });
  }

  const totalQty = form.items.reduce((sum, item) => sum + (Number(item.quantity || 0) || 0), 0);
  const computedTotal = form.items.reduce(
    (sum, item) => sum + (Number(item.quantity || 0) || 0) * (Number(item.rate || 0) || 0),
    0
  );

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.companyDetails.trim() && !form.customerName.trim()) {
      setError('Please enter either a Company Name or Contact / Person Name.');
      return;
    }

    const cleanedItems = form.items
      .map((item, idx) => ({
        serialNumber: idx + 1,
        itemName: String(item.itemName || '').trim(),
        quantity: Number(item.quantity || 0) || 0,
        uom: String(item.uom || 'Nos').trim() || 'Nos',
        rate: Number(item.rate || 0) || 0,
        stage: item.stage || 'Pending',
      }))
      .filter((item) => item.itemName);

    if (cleanedItems.length === 0) {
      setError('Please enter at least one item in the Order Items table.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const payload = {
        customerName: form.customerName.trim() || form.companyDetails.trim(),
        companyDetails: form.companyDetails.trim(),
        contactInformation: {
          mobileNumber: form.mobileNumber.trim(),
          email: form.email.trim(),
          address: form.address.trim(),
        },
        items: cleanedItems,
        productOrServiceDetails: cleanedItems.map((i) => i.itemName).join(', '),
        quantity: cleanedItems.reduce((sum, i) => sum + i.quantity, 0),
        purchaseQuantity: Number(form.purchaseQuantity || 0),
        stockQuantity: Number(form.stockQuantity || 0),
        pricingInformation: {
          unitPrice: Number(cleanedItems[0].rate || 0),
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

        {!isEdit && customers.length > 0 && (
          <div className="form-field">
            <span className="form-label">Auto-Fill from Customer Master (Optional)</span>
            <GlassSelect
              value={selectedCustomerId}
              onChange={handleCustomerAutoFill}
              placeholder="Select a saved company / customer..."
              options={[
                { value: '', label: 'Select a saved company / customer...' },
                ...customers.map((c) => ({
                  value: c._id,
                  label: c.companyName ? `${c.companyName} — ${c.customerName}` : c.customerName,
                })),
              ]}
            />
          </div>
        )}

        <div className="form-grid">
          <div className="form-field">
            <label className="form-label" htmlFor="order-company">Company Name</label>
            <input
              id="order-company"
              name="companyDetails"
              type="text"
              className="form-input"
              placeholder="e.g., Mehta Heavy Industries Pvt Ltd"
              value={form.companyDetails}
              onChange={(e) => setField('companyDetails', e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="order-customer-name">Contact / Person Name</label>
            <input
              id="order-customer-name"
              name="customerName"
              type="text"
              className="form-input"
              placeholder="Required if Company Name is blank"
              value={form.customerName}
              onChange={(e) => setField('customerName', e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="order-mobile">Customer Mobile</label>
            <input
              id="order-mobile"
              name="mobileNumber"
              type="text"
              className="form-input"
              value={form.mobileNumber}
              onChange={(e) => setField('mobileNumber', e.target.value)}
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
            <span className="form-label">Order Status</span>
            <GlassSelect
              value={form.currentStatus}
              onChange={(val) => setField('currentStatus', val)}
              options={statuses}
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

        <div className="order-items-section">
          <div className="order-items-header">
            <div>
              <span className="form-label">Order Line Items *</span>
              <span className="order-items-summary">
                Total Qty: <strong>{totalQty}</strong> • Grand Total:{' '}
                <strong>{formatCurrency(computedTotal)}</strong>
              </span>
            </div>
            <div className="order-items-actions">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => addItemRows(1)}
              >
                <Plus size={14} /> Add Row
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => addItemRows(5)}
              >
                <Plus size={14} /> Add 5 Rows
              </button>
            </div>
          </div>

          <datalist id="order-uom-suggestions">
            {UOM_SUGGESTIONS.map((u) => (
              <option key={u} value={u} />
            ))}
          </datalist>

          <div className="order-items-table-wrap">
            <table className="order-items-table">
              <thead>
                <tr>
                  <th>Sr.</th>
                  <th>Item Name</th>
                  <th>Qty</th>
                  <th>UOM</th>
                  <th>Rate (INR)</th>
                  <th>Stage</th>
                  <th aria-label="Remove" />
                </tr>
              </thead>
              <tbody>
                {form.items.map((item, idx) => (
                  <tr key={idx}>
                    <td className="order-item-sr">{idx + 1}</td>
                    <td>
                      <input
                        type="text"
                        className="form-input"
                        aria-label={`Item Name ${idx + 1}`}
                        placeholder="e.g., SS 304 Flange"
                        value={item.itemName}
                        onChange={(e) => updateItem(idx, 'itemName', e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min={0}
                        step="any"
                        className="form-input"
                        aria-label={`Quantity ${idx + 1}`}
                        value={item.quantity}
                        onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        list="order-uom-suggestions"
                        className="form-input"
                        aria-label={`UOM ${idx + 1}`}
                        value={item.uom}
                        onChange={(e) => updateItem(idx, 'uom', e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        className="form-input"
                        aria-label={`Rate ${idx + 1}`}
                        placeholder="0.00"
                        value={item.rate}
                        onChange={(e) => updateItem(idx, 'rate', e.target.value)}
                      />
                    </td>
                    <td>
                      <select
                        className={`order-item-stage-select ${getItemStageClass(item.stage)}`}
                        aria-label={`Stage ${idx + 1}`}
                        value={item.stage}
                        onChange={(e) => updateItem(idx, 'stage', e.target.value)}
                      >
                        {ITEM_STAGE_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        title="Remove row"
                        aria-label={`Remove row ${idx + 1}`}
                        onClick={() => removeItemRow(idx)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </form>
    </Modal>
  );
}
