import { useEffect, useState } from 'react';
import { Modal } from '../../components/common/Modal';
import { Loader } from '../../components/common/Loader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { getCustomerById } from '../../services/customerService';
import { formatCurrency, formatDate } from '../../utils/formatters';
import './CustomerDetailModal.css';

export function CustomerDetailModal({ isOpen, onClose, customerId }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen || !customerId) return;
    let active = true;
    setLoading(true);
    getCustomerById(customerId)
      .then((data) => {
        if (active) setDetail(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, customerId]);

  const customer = detail?.customer;
  const orders = detail?.orders || [];
  const ledger = detail?.ledgerAccount;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Customer Details" size="lg">
      {loading || !customer ? (
        <Loader />
      ) : (
        <div className="customer-detail-body">
          <div className="customer-detail-header-card">
            <div>
              <h3>{customer.customerName}</h3>
              <p>
                {customer.companyName || 'Individual'} • {customer.mobileNumber}
                {customer.email ? ` • ${customer.email}` : ''}
              </p>
            </div>
            <StatusBadge label={customer.isActive ? 'Active' : 'Inactive'} />
          </div>

          <dl className="customer-detail-grid">
            <div>
              <dt>Contact Person</dt>
              <dd>{customer.contactPerson || '-'}</dd>
            </div>
            <div>
              <dt>Address</dt>
              <dd>{customer.address || '-'}</dd>
            </div>
            <div>
              <dt>Ledger Balance</dt>
              <dd>{ledger ? formatCurrency(ledger.currentBalance) : 'No ledger account'}</dd>
            </div>
            <div>
              <dt>Remarks</dt>
              <dd>{customer.remarks || '-'}</dd>
            </div>
          </dl>

          <div className="customer-orders-section">
            <h4>Order History ({orders.length})</h4>
            {orders.length === 0 ? (
              <p className="page-subtitle">No orders recorded for this customer yet.</p>
            ) : (
              <div className="customer-orders-list">
                {orders.map((o) => (
                  <div key={o._id} className="customer-order-item">
                    <div>
                      <strong>{o.orderNumber}</strong>
                      <span>
                        {o.productOrServiceDetails} • Qty: {o.quantity} •{' '}
                        {formatDate(o.orderDate)}
                      </span>
                    </div>
                    <div className="customer-order-right">
                      <span>{formatCurrency(o.pricingInformation?.totalAmount || 0)}</span>
                      <StatusBadge label={o.currentStatus} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
