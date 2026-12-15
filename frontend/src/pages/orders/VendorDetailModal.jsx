import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal } from '../../components/common/Modal';
import { Loader } from '../../components/common/Loader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { CommunicationTimeline } from '../../components/communication/CommunicationTimeline';
import { getVendorById } from '../../services/vendorService';
import { formatCurrency, formatDate } from '../../utils/formatters';
import './VendorDetailModal.css';

export function VendorDetailModal({ isOpen, onClose, vendorId }) {
  const navigate = useNavigate();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen || !vendorId) return;
    let active = true;
    setLoading(true);
    getVendorById(vendorId)
      .then((data) => {
        if (active) setDetail(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, vendorId]);

  const vendor = detail?.vendor;
  const orders = detail?.orders || [];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Vendor Details & Order History" size="lg">
      {loading || !vendor ? (
        <Loader />
      ) : (
        <div className="vendor-detail-body">
          <div className="vendor-detail-header">
            <div>
              <h3>{vendor.vendorName}</h3>
              <p>
                {vendor.companyName || 'Vendor'} • {vendor.mobileNumber}
                {vendor.email ? ` • ${vendor.email}` : ''}
              </p>
            </div>
            <StatusBadge label={vendor.isActive ? 'Active' : 'Inactive'} />
          </div>

          <dl className="vendor-detail-grid">
            <div>
              <dt>Contact Person</dt>
              <dd>{vendor.contactPerson || '-'}</dd>
            </div>
            <div>
              <dt>Activity Category</dt>
              <dd>{vendor.activityCategory || '-'}</dd>
            </div>
            <div>
              <dt>Address</dt>
              <dd>{vendor.address || '-'}</dd>
            </div>
            <div>
              <dt>Remarks</dt>
              <dd>{vendor.remarks || '-'}</dd>
            </div>
          </dl>

          <div className="vendor-orders-section">
            <h4>Vendor-Wise Order History ({orders.length})</h4>
            {orders.length === 0 ? (
              <p className="page-subtitle">No orders assigned to this vendor yet.</p>
            ) : (
              <div className="vendor-orders-list">
                {orders.map((o) => (
                  <button
                    key={o._id}
                    type="button"
                    className="vendor-order-item"
                    onClick={() => {
                      onClose();
                      navigate(`/orders/${o._id}`);
                    }}
                  >
                    <div>
                      <strong>{o.orderNumber} — {o.customerName}</strong>
                      <span>
                        {o.productOrServiceDetails} • Qty: {o.quantity} • {formatDate(o.orderDate)}
                      </span>
                    </div>
                    <div className="vendor-order-right">
                      <span>{formatCurrency(o.pricingInformation?.totalAmount || 0)}</span>
                      <StatusBadge label={o.currentStatus} />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <CommunicationTimeline
            entityType="Vendor"
            entityId={vendor._id}
            defaultPhone={vendor.mobileNumber}
            defaultEmail={vendor.email}
          />
        </div>
      )}
    </Modal>
  );
}
