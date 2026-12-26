import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Upload,
  Download,
  Eye,
  Edit2,
  Trash2,
  Package,
  Clock,
  AlertTriangle,
  CheckCircle2,
  MessageCircle,
  MessageSquare,
  Mail,
  LayoutGrid,
  List,
} from 'lucide-react';
import { DataTable } from '../../components/common/DataTable';
import { FilterBar } from '../../components/common/FilterBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { StatusDot, StatusDotLegend } from '../../components/common/StatusDot';
import { EmptyState } from '../../components/common/EmptyState';
import { Loader } from '../../components/common/Loader';
import { KpiCard } from '../../components/common/KpiCard';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { BulkImportModal } from '../../components/bulk/BulkImportModal';
import { WhatsAppModal } from '../../components/communication/WhatsAppModal';
import { EmailModal } from '../../components/communication/EmailModal';
import { OrderFormModal } from './OrderFormModal';
import { useAuth } from '../../hooks/useAuth';
import { useConfig } from '../../hooks/useConfig';
import { useDebounce } from '../../hooks/useDebounce';
import { usePagination } from '../../hooks/usePagination';
import { MODULES, PERMISSIONS } from '../../config/constants';
import { listVendors } from '../../services/vendorService';
import {
  bulkImportOrders,
  createOrder,
  deleteOrder,
  exportOrdersExcel,
  getOrderMonitoringSummary,
  listOrders,
  updateOrder,
  updateOrderStatus,
} from '../../services/orderService';
import { buildWhatsAppUrl, formatCurrency, formatDate } from '../../utils/formatters';
import { triggerBlobDownload } from '../../utils/downloadHelper';
import './OrdersListPage.css';

export function OrdersListPage() {
  const navigate = useNavigate();
  const { can } = useAuth();
  const { config } = useConfig();
  const statuses = config.orderStatuses;
  const canAdd = can(MODULES.ORDERS, PERMISSIONS.ADD);
  const canEdit = can(MODULES.ORDERS, PERMISSIONS.EDIT);
  const canDelete = can(MODULES.ORDERS, PERMISSIONS.DELETE);
  const canExport = can(MODULES.ORDERS, PERMISSIONS.EXPORT);
  const canSendComm = can(MODULES.COMMUNICATIONS, PERMISSIONS.ADD);

  const [orders, setOrders] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkWaOpen, setBulkWaOpen] = useState(false);
  const [bulkEmailOpen, setBulkEmailOpen] = useState(false);
  const [vendors, setVendors] = useState([]);
  const [monitoring, setMonitoring] = useState(null);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [vendorFilter, setVendorFilter] = useState('');
  const [delayedFilter, setDelayedFilter] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const { page, limit, setPage, setLimit, resetPage } = usePagination(12);

  const [formOpen, setFormOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);
  const [prefillOrder, setPrefillOrder] = useState(null);
  const [viewMode, setViewMode] = useState('cards'); // cards | table
  const [density, setDensity] = useState('compact'); // comfortable | compact
  const [importOpen, setImportOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchOrdersData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ordersRes, monData, vendorsRes] = await Promise.all([
        listOrders({
          page,
          limit,
          search: debouncedSearch || undefined,
          status: statusFilter || undefined,
          vendorId: vendorFilter || undefined,
          delayedOnly: delayedFilter || undefined,
        }),
        getOrderMonitoringSummary().catch(() => null),
        listVendors({ limit: 200 }).catch(() => ({ data: [] })),
      ]);
      setOrders(ordersRes.data || []);
      setMeta(ordersRes.meta || null);
      setMonitoring(monData);
      setVendors(vendorsRes.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load orders.');
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, statusFilter, vendorFilter, delayedFilter]);

  useEffect(() => {
    fetchOrdersData();
  }, [fetchOrdersData]);

  async function handleQuickStatusChange(orderId, nextStatus) {
    try {
      await updateOrderStatus(orderId, { status: nextStatus });
      await fetchOrdersData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update order status.');
    }
  }

  const partyGroups = useMemo(() => {
    const map = new Map();
    for (const order of orders) {
      const key = String(order.customerName || 'Unnamed Party').trim().toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          key,
          customerName: order.customerName || 'Unnamed Party',
          companyDetails: order.companyDetails || '',
          contactInformation: order.contactInformation || {},
          items: [],
        });
      }
      map.get(key).items.push(order);
    }
    return Array.from(map.values());
  }, [orders]);

  async function handleSaveOrder(payload) {
    if (editingOrder) {
      await updateOrder(editingOrder._id, payload);
    } else {
      await createOrder(payload);
    }
    await fetchOrdersData();
  }

  async function handleExport() {
    const blob = await exportOrdersExcel({
      search: debouncedSearch || undefined,
      status: statusFilter || undefined,
      vendorId: vendorFilter || undefined,
      delayedOnly: delayedFilter || undefined,
    });
    triggerBlobDownload(blob, 'arihant-orders.xlsx');
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    await deleteOrder(deleteTarget._id);
    setDeleteTarget(null);
    await fetchOrdersData();
  }

  const statusCountMap = (monitoring?.statusBreakdown || []).reduce((acc, item) => {
    acc[item.status] = item.count;
    return acc;
  }, {});
  const totalOrdersCount = Object.values(statusCountMap).reduce((s, c) => s + c, 0);

  function toggleSelect(id) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  const columns = [
    ...(canSendComm
      ? [
          {
            key: 'select',
            header: '',
            width: '36px',
            render: (row) => (
              <input
                type="checkbox"
                checked={selectedIds.includes(row._id)}
                onChange={() => toggleSelect(row._id)}
                onClick={(e) => e.stopPropagation()}
              />
            ),
          },
        ]
      : []),
    {
      key: 'orderNumber',
      header: 'Order No.',
      render: (row) => <strong>{row.orderNumber}</strong>,
    },
    {
      key: 'customerName',
      header: 'Customer',
      render: (row) => row.customerName || '-',
    },
    {
      key: 'productOrServiceDetails',
      header: 'Product / Service',
      render: (row) => row.productOrServiceDetails || '-',
    },
    {
      key: 'quantity',
      header: 'Qty',
      render: (row) => row.quantity ?? 0,
    },
    {
      key: 'totalAmount',
      header: 'Amount',
      render: (row) => formatCurrency(row.pricingInformation?.totalAmount || 0),
    },
    {
      key: 'assignedVendor',
      header: 'Vendor',
      render: (row) => row.assignedVendor?.vendorName || 'Unassigned',
    },
    {
      key: 'currentStatus',
      header: 'Status',
      render: (row) => <StatusBadge label={row.currentStatus} />,
    },
    {
      key: 'expectedDeliveryDate',
      header: 'Expected Delivery',
      render: (row) => {
        const isDelayed =
          row.expectedDeliveryDate &&
          new Date(row.expectedDeliveryDate) < new Date() &&
          !['Completed', 'Delivered', 'Cancelled'].includes(row.currentStatus);
        return (
          <div className="order-delivery-cell">
            <span>{formatDate(row.expectedDeliveryDate)}</span>
            {isDelayed && <StatusBadge label="Delayed" variant="badge-hot" />}
          </div>
        );
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="order-row-actions" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            title="View Details"
            aria-label="View Details"
            onClick={() => navigate(`/orders/${row._id}`)}
          >
            <Eye size={14} />
          </button>
          {canEdit && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              title="Edit Order"
              aria-label="Edit Order"
              onClick={() => {
                setEditingOrder(row);
                setFormOpen(true);
              }}
            >
              <Edit2 size={14} />
            </button>
          )}
          {canDelete && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              title="Delete Order"
              aria-label="Delete Order"
              onClick={() => setDeleteTarget(row)}
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Order Management</h1>
          <p className="page-subtitle">
            Manage customer orders, vendor assignments, delivery timelines, and bulk uploads.
          </p>
        </div>

        <div className="order-header-actions">
          {canAdd && (
            <button type="button" className="btn btn-secondary" onClick={() => setImportOpen(true)}>
              <Upload size={15} /> Bulk Import
            </button>
          )}
          {canExport && (
            <button type="button" className="btn btn-secondary" onClick={handleExport}>
              <Download size={15} /> Export Excel
            </button>
          )}
          {canAdd && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setEditingOrder(null);
                setPrefillOrder(null);
                setFormOpen(true);
              }}
            >
              <Plus size={16} /> Create Order
            </button>
          )}
        </div>
      </div>

      {monitoring && (
        <div className="orders-kpi-grid">
          <KpiCard title="Total Orders" value={totalOrdersCount} icon={Package} tone="primary" />
          <KpiCard
            title="Vendor Pending"
            value={statusCountMap['Vendor Pending'] || 0}
            icon={Clock}
            tone="warning"
          />
          <KpiCard
            title="Completed / Delivered"
            value={(statusCountMap.Completed || 0) + (statusCountMap.Delivered || 0)}
            icon={CheckCircle2}
            tone="success"
          />
          <KpiCard
            title="Delayed Orders"
            value={monitoring.delayedCount || 0}
            icon={AlertTriangle}
            tone="danger"
          />
        </div>
      )}

      {error && <div className="alert-error orders-error">{error}</div>}

      <FilterBar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          resetPage();
        }}
        searchPlaceholder="Search order number, customer, product..."
        filters={[
          {
            key: 'status',
            label: 'Statuses',
            value: statusFilter,
            onChange: (val) => {
              setStatusFilter(val);
              resetPage();
            },
            options: statuses,
          },
          {
            key: 'vendor',
            label: 'Vendors',
            value: vendorFilter,
            onChange: (val) => {
              setVendorFilter(val);
              resetPage();
            },
            options: vendors.map((v) => ({ value: v._id, label: v.vendorName })),
          },
          {
            key: 'delayedOnly',
            label: 'Schedule',
            value: delayedFilter,
            onChange: (val) => {
              setDelayedFilter(val);
              resetPage();
            },
            options: [{ value: 'true', label: 'Delayed Only' }],
          },
        ]}
        onReset={() => {
          setSearch('');
          setStatusFilter('');
          setVendorFilter('');
          setDelayedFilter('');
          resetPage();
        }}
        actions={
          canSendComm &&
          selectedIds.length > 0 && (
            <div className="order-bulk-bar">
              <span>{selectedIds.length} selected</span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setBulkWaOpen(true)}
              >
                <MessageSquare size={13} /> Bulk WA
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setBulkEmailOpen(true)}
              >
                <Mail size={13} /> Bulk Email
              </button>
            </div>
          )
        }
      />

      <div className="orders-view-bar">
        <div className="orders-view-toggles">
          <div className="orders-segmented">
            <button
              type="button"
              className={viewMode === 'cards' ? 'is-active' : ''}
              onClick={() => setViewMode('cards')}
            >
              <LayoutGrid size={14} /> Cards
            </button>
            <button
              type="button"
              className={viewMode === 'table' ? 'is-active' : ''}
              onClick={() => setViewMode('table')}
            >
              <List size={14} /> Table
            </button>
          </div>

          {viewMode === 'cards' && (
            <div className="orders-segmented">
              <button
                type="button"
                className={density === 'comfortable' ? 'is-active' : ''}
                onClick={() => setDensity('comfortable')}
              >
                Comfortable
              </button>
              <button
                type="button"
                className={density === 'compact' ? 'is-active' : ''}
                onClick={() => setDensity('compact')}
              >
                Compact
              </button>
            </div>
          )}
        </div>

        {viewMode === 'cards' && <StatusDotLegend />}
      </div>

      {viewMode === 'cards' ? (
        loading ? (
          <div className="card">
            <Loader />
          </div>
        ) : partyGroups.length === 0 ? (
          <div className="card">
            <EmptyState
              title="No orders found"
              description="Create a new order or adjust your active filters."
            />
          </div>
        ) : (
          <div className={`orders-cards-grid density-${density}`}>
            {partyGroups.map((group) => (
              <div key={group.key} className="order-party-card">
                <div className="order-party-head">
                  <div className="order-party-title">
                    <strong title={group.customerName}>{group.customerName}</strong>
                    <span className="order-party-count">{group.items.length}</span>
                  </div>
                  <div className="order-party-head-actions">
                    {buildWhatsAppUrl(group.contactInformation?.mobileNumber) && (
                      <a
                        href={buildWhatsAppUrl(group.contactInformation?.mobileNumber)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="order-party-wa-btn"
                        title={`Chat on WhatsApp (${group.contactInformation?.mobileNumber})`}
                        aria-label={`Chat on WhatsApp with ${group.customerName}`}
                      >
                        <MessageCircle size={13} />
                      </a>
                    )}
                    {canAdd && (
                      <button
                        type="button"
                        className="order-party-add-btn"
                        title={`Add order for ${group.customerName}`}
                        aria-label={`Add order for ${group.customerName}`}
                        onClick={() => {
                          setEditingOrder(null);
                          setPrefillOrder({
                            customerName: group.customerName,
                            companyDetails: group.companyDetails,
                            mobileNumber: group.contactInformation?.mobileNumber || '',
                            email: group.contactInformation?.email || '',
                            address: group.contactInformation?.address || '',
                          });
                          setFormOpen(true);
                        }}
                      >
                        <Plus size={14} />
                      </button>
                    )}
                  </div>
                </div>

                <div className="order-party-items">
                  {group.items.map((item) => {
                    const isDelayed =
                      item.expectedDeliveryDate &&
                      new Date(item.expectedDeliveryDate) < new Date() &&
                      !['Completed', 'Delivered', 'Cancelled'].includes(item.currentStatus);
                    const dotColor = isDelayed ? 'danger' : null;
                    return (
                      <div key={item._id} className="order-party-item-row">
                        <StatusDot
                          status={isDelayed ? `Delayed — ${item.currentStatus}` : item.currentStatus}
                          color={dotColor}
                          size="sm"
                          options={canEdit ? statuses : []}
                          onChange={canEdit ? (next) => handleQuickStatusChange(item._id, next) : null}
                        />
                        <button
                          type="button"
                          className="order-party-item-name"
                          title={`${item.productOrServiceDetails} (${item.orderNumber})`}
                          onClick={() => navigate(`/orders/${item._id}`)}
                        >
                          {item.productOrServiceDetails || item.orderNumber}
                        </button>
                        <span className="order-party-item-qty">
                          {item.quantity ?? 0}
                          {item.stockQuantity > 0 ? ` (+${item.stockQuantity})` : ''}
                        </span>
                        {canEdit && (
                          <button
                            type="button"
                            className="order-party-edit-btn"
                            title="Edit Order"
                            aria-label="Edit Order"
                            onClick={() => {
                              setPrefillOrder(null);
                              setEditingOrder(item);
                              setFormOpen(true);
                            }}
                          >
                            <Edit2 size={12} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <DataTable
          columns={columns}
          rows={orders}
          loading={loading}
          meta={meta}
          onPageChange={setPage}
          onLimitChange={(nextLimit) => {
            setLimit(nextLimit);
            resetPage();
          }}
          onRowClick={(row) => navigate(`/orders/${row._id}`)}
        />
      )}

      <OrderFormModal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setPrefillOrder(null);
        }}
        onSubmit={handleSaveOrder}
        initialOrder={editingOrder}
        prefillData={prefillOrder}
        vendors={vendors}
        statuses={statuses}
      />

      <BulkImportModal
        isOpen={importOpen}
        onClose={() => setImportOpen(false)}
        title="Bulk Import Orders (Excel / CSV)"
        hint="Required columns: customer_name, mobile_number, product_or_service_details. Optional: order_number, quantity, unit_price, total_amount, current_status."
        onUpload={async (file) => {
          const res = await bulkImportOrders(file);
          await fetchOrdersData();
          return res;
        }}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Order"
        message={`Are you sure you want to delete order '${deleteTarget?.orderNumber}'?`}
        confirmLabel="Delete"
      />

      <WhatsAppModal
        isOpen={bulkWaOpen}
        onClose={() => setBulkWaOpen(false)}
        entityType="Order"
        entityIds={selectedIds}
        onSuccess={() => setSelectedIds([])}
      />

      <EmailModal
        isOpen={bulkEmailOpen}
        onClose={() => setBulkEmailOpen(false)}
        entityType="Order"
        entityIds={selectedIds}
        onSuccess={() => setSelectedIds([])}
      />
    </div>
  );
}
