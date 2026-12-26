import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Edit2, Package, Factory, Calendar } from 'lucide-react';
import { Loader } from '../../components/common/Loader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { KpiCard } from '../../components/common/KpiCard';
import { GlassSelect } from '../../components/common/GlassSelect';
import { OrderFormModal } from './OrderFormModal';
import { CommunicationTimeline } from '../../components/communication/CommunicationTimeline';
import { useAuth } from '../../hooks/useAuth';
import { useConfig } from '../../hooks/useConfig';
import { MODULES, PERMISSIONS } from '../../config/constants';
import { listVendors } from '../../services/vendorService';
import { getOrderById, updateOrder, updateOrderStatus } from '../../services/orderService';
import { formatCurrency, formatDate } from '../../utils/formatters';
import './OrderDetailPage.css';

export function OrderDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { can } = useAuth();
  const { config } = useConfig();
  const statuses = config.orderStatuses;
  const canEdit = can(MODULES.ORDERS, PERMISSIONS.EDIT);

  const [order, setOrder] = useState(null);
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [nextStatus, setNextStatus] = useState('');
  const [statusRemarks, setStatusRemarks] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  const fetchOrder = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [orderData, vendorsRes] = await Promise.all([
        getOrderById(id),
        listVendors({ limit: 200 }).catch(() => ({ data: [] })),
      ]);
      setOrder(orderData);
      setNextStatus(orderData.currentStatus);
      setStatusRemarks(orderData.internalRemarks || '');
      setVendors(vendorsRes.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load order details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  async function handleStatusUpdate(e) {
    e.preventDefault();
    setUpdatingStatus(true);
    try {
      await updateOrderStatus(id, { status: nextStatus, internalRemarks: statusRemarks });
      await fetchOrder();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update order status.');
    } finally {
      setUpdatingStatus(false);
    }
  }

  if (loading) {
    return (
      <div className="card">
        <Loader />
      </div>
    );
  }

  if (!order) {
    return <div className="alert-error">{error || 'Order not found.'}</div>;
  }

  const isDelayed =
    order.expectedDeliveryDate &&
    new Date(order.expectedDeliveryDate) < new Date() &&
    !['Completed', 'Delivered', 'Cancelled'].includes(order.currentStatus);

  return (
    <div>
      <div className="page-header">
        <div className="order-detail-title-row">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => navigate('/orders')}
          >
            <ArrowLeft size={14} /> Back
          </button>
          <div>
            <h1 className="page-title">{order.orderNumber}</h1>
            <p className="page-subtitle">
              {order.customerName}
              {order.companyDetails ? ` • ${order.companyDetails}` : ''} •{' '}
              {order.contactInformation?.mobileNumber}
            </p>
          </div>
        </div>

        {canEdit && (
          <button type="button" className="btn btn-primary" onClick={() => setEditOpen(true)}>
            <Edit2 size={15} /> Edit Order
          </button>
        )}
      </div>

      {error && <div className="alert-error order-detail-error">{error}</div>}

      <div className="order-kpi-grid">
        <KpiCard
          title="Order Status"
          value={order.currentStatus}
          subtitle={isDelayed ? 'Delayed past expected date' : 'On schedule'}
          icon={Package}
          tone={isDelayed ? 'danger' : 'primary'}
        />
        <KpiCard
          title="Order Value"
          value={formatCurrency(order.pricingInformation?.totalAmount || 0)}
          subtitle={`Qty: ${order.quantity} × ${formatCurrency(
            order.pricingInformation?.unitPrice || 0
          )}`}
          icon={Package}
          tone="success"
        />
        <KpiCard
          title="Assigned Vendor"
          value={order.assignedVendor?.vendorName || 'Unassigned'}
          subtitle={order.vendorActivityCategory || 'General'}
          icon={Factory}
          tone="primary"
        />
        <KpiCard
          title="Expected Delivery"
          value={formatDate(order.expectedDeliveryDate)}
          subtitle={`Order Date: ${formatDate(order.orderDate)}`}
          icon={Calendar}
          tone={isDelayed ? 'danger' : 'warning'}
        />
      </div>

      {canEdit && (
        <form className="card order-status-bar" onSubmit={handleStatusUpdate}>
          <div className="order-status-field">
            <label className="form-label">Update Order Status</label>
            <GlassSelect value={nextStatus} onChange={setNextStatus} options={statuses} />
          </div>
          <div className="order-status-remarks">
            <label className="form-label">Internal Remarks</label>
            <input
              type="text"
              className="form-input"
              value={statusRemarks}
              onChange={(e) => setStatusRemarks(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={updatingStatus}>
            {updatingStatus ? 'Updating...' : 'Save Status'}
          </button>
        </form>
      )}

      <div className="order-detail-grid">
        <div className="card">
          <h3 className="order-section-heading">Order &amp; Customer Details</h3>
          <dl className="order-info-list">
            <div>
              <dt>Product / Service</dt>
              <dd>{order.productOrServiceDetails}</dd>
            </div>
            <div>
              <dt>Order Description</dt>
              <dd>{order.orderDescription || '-'}</dd>
            </div>
            <div>
              <dt>Customer Email</dt>
              <dd>{order.contactInformation?.email || '-'}</dd>
            </div>
            <div>
              <dt>Delivery Address</dt>
              <dd>{order.contactInformation?.address || '-'}</dd>
            </div>
            <div>
              <dt>Delivered At</dt>
              <dd>{formatDate(order.deliveredAt)}</dd>
            </div>
          </dl>
        </div>

        <div className="card">
          <h3 className="order-section-heading">Vendor &amp; Linked Records</h3>
          <dl className="order-info-list">
            <div>
              <dt>Assigned Vendor</dt>
              <dd>{order.assignedVendor?.vendorName || 'None'}</dd>
            </div>
            <div>
              <dt>Vendor Contact</dt>
              <dd>{order.assignedVendor?.mobileNumber || '-'}</dd>
            </div>
            <div>
              <dt>Vendor Order Status</dt>
              <dd>{order.vendorOrderStatus ? <StatusBadge label={order.vendorOrderStatus} /> : '-'}</dd>
            </div>
            <div>
              <dt>Linked Lead</dt>
              <dd>{order.linkedLead ? order.linkedLead.leadName : 'Direct Order'}</dd>
            </div>
            <div>
              <dt>Internal Remarks</dt>
              <dd>{order.internalRemarks || '-'}</dd>
            </div>
          </dl>
        </div>
      </div>

      {Array.isArray(order.items) && order.items.length > 0 && (
        <div className="card order-detail-items-card">
          <h3 className="order-section-heading">Order Line Items ({order.items.length})</h3>
          <div className="order-detail-items-wrap">
            <table className="order-detail-items-table">
              <thead>
                <tr>
                  <th>Sr.</th>
                  <th>Item Name</th>
                  <th>Qty</th>
                  <th>UOM</th>
                  <th className="order-detail-rate-col">Rate (INR)</th>
                  <th>Stage</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item, idx) => (
                  <tr key={idx}>
                    <td>{item.serialNumber || idx + 1}</td>
                    <td><strong>{item.itemName || '-'}</strong></td>
                    <td>{item.quantity ?? 0}</td>
                    <td>{item.uom || 'Nos'}</td>
                    <td className="order-detail-rate-col">{formatCurrency(item.rate || 0)}</td>
                    <td>
                      <StatusBadge
                        label={item.stage || 'Pending'}
                        variant={
                          item.stage === 'In Stock' || item.stage === 'Completed'
                            ? 'badge-converted'
                            : String(item.stage || '').includes('Vendor')
                              ? 'badge-warm'
                              : 'badge-new'
                        }
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <CommunicationTimeline
        entityType="Order"
        entityId={order._id}
        defaultPhone={order.contactInformation?.mobileNumber}
        defaultEmail={order.contactInformation?.email}
      />

      <OrderFormModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        onSubmit={async (payload) => {
          await updateOrder(id, payload);
          await fetchOrder();
        }}
        initialOrder={order}
        vendors={vendors}
        statuses={statuses}
      />
    </div>
  );
}
