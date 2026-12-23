import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FilterBar } from '../../components/common/FilterBar';
import { Loader } from '../../components/common/Loader';
import { EmptyState } from '../../components/common/EmptyState';
import { StatusDot, StatusDotLegend } from '../../components/common/StatusDot';
import { useAuth } from '../../hooks/useAuth';
import { useDebounce } from '../../hooks/useDebounce';
import { MODULES, PERMISSIONS } from '../../config/constants';
import { getVendorPurchaseBoard } from '../../services/vendorService';
import { updateOrder } from '../../services/orderService';
import './PurchaseBoard.css';

const PURCHASE_STATUS_OPTIONS = [
  'Not Purchased',
  'Ordered',
  'Half Received',
  'Received',
];

export function PurchaseBoard({ onOpenVendor = null }) {
  const navigate = useNavigate();
  const { can } = useAuth();
  const canEditOrder = can(MODULES.ORDERS, PERMISSIONS.EDIT);

  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const debouncedSearch = useDebounce(search, 300);

  const loadBoard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getVendorPurchaseBoard({
        search: debouncedSearch || undefined,
        vendorOrderStatus: statusFilter || undefined,
      });
      setGroups(data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load vendor purchase board.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter]);

  useEffect(() => {
    loadBoard();
  }, [loadBoard]);

  async function handleStatusChange(orderId, nextStatus) {
    try {
      await updateOrder(orderId, { vendorOrderStatus: nextStatus });
      await loadBoard();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update purchase status.');
    }
  }

  return (
    <div className="purchase-board-wrap">
      {error && <div className="alert-error vendors-error">{error}</div>}

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search vendor, product, customer..."
        filters={[
          {
            key: 'purchaseStatus',
            label: 'Purchase Status',
            value: statusFilter,
            onChange: setStatusFilter,
            options: PURCHASE_STATUS_OPTIONS,
          },
        ]}
        onReset={() => {
          setSearch('');
          setStatusFilter('');
        }}
      />

      <div className="purchase-legend-bar">
        <span className="purchase-summary-text">
          {groups.length} vendor{groups.length === 1 ? '' : 's'} with assigned items
        </span>
        <StatusDotLegend
          items={[
            { key: 'warning', label: 'Not Purchased / Half Received' },
            { key: 'info', label: 'Ordered' },
            { key: 'success', label: 'Received' },
          ]}
        />
      </div>

      {loading ? (
        <div className="card">
          <Loader />
        </div>
      ) : groups.length === 0 ? (
        <div className="card">
          <EmptyState
            title="No vendor purchase items"
            description="Assign a vendor while creating or editing an Order to track procurement here automatically."
          />
        </div>
      ) : (
        <div className="purchase-cards-grid">
          {groups.map((group) => (
            <div key={group.vendorId} className="purchase-vendor-card">
              <div className="purchase-vendor-head">
                <div className="purchase-vendor-title">
                  <button
                    type="button"
                    className="purchase-vendor-name-btn"
                    onClick={() => onOpenVendor && onOpenVendor(group.vendorId)}
                  >
                    {group.vendorName}
                  </button>
                  <span className="purchase-vendor-count">{group.items.length}</span>
                </div>
                {group.activityCategory && (
                  <span className="purchase-vendor-cat">{group.activityCategory}</span>
                )}
              </div>

              <div className="purchase-vendor-items">
                {group.items.map((item) => {
                  const displayQty =
                    item.purchaseQuantity > 0
                      ? item.purchaseQuantity
                      : (item.quantity || 0) + (item.stockQuantity || 0);
                  return (
                    <div key={item._id} className="purchase-item-row">
                      <StatusDot
                        status={item.vendorOrderStatus || 'Not Purchased'}
                        size="sm"
                        options={canEditOrder ? PURCHASE_STATUS_OPTIONS : []}
                        onChange={
                          canEditOrder ? (next) => handleStatusChange(item._id, next) : null
                        }
                      />
                      <div className="purchase-item-info">
                        <button
                          type="button"
                          className="purchase-item-product"
                          onClick={() => navigate(`/orders/${item._id}`)}
                        >
                          {item.productOrServiceDetails || item.orderNumber}
                        </button>
                        <span className="purchase-item-customer">
                          For: {item.customerName}
                        </span>
                      </div>
                      <span className="purchase-item-qty">{displayQty}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
