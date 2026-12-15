import { useCallback, useEffect, useState } from 'react';
import { Plus, Eye, Edit2 } from 'lucide-react';
import { DataTable } from '../../components/common/DataTable';
import { FilterBar } from '../../components/common/FilterBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { CustomerFormModal } from './CustomerFormModal';
import { CustomerDetailModal } from './CustomerDetailModal';
import { useAuth } from '../../hooks/useAuth';
import { useDebounce } from '../../hooks/useDebounce';
import { usePagination } from '../../hooks/usePagination';
import { MODULES, PERMISSIONS } from '../../config/constants';
import {
  createCustomer,
  listCustomers,
  updateCustomer,
} from '../../services/customerService';
import './CustomersPage.css';

export function CustomersPage() {
  const { can } = useAuth();
  const canAdd = can(MODULES.CUSTOMERS, PERMISSIONS.ADD);
  const canEdit = can(MODULES.CUSTOMERS, PERMISSIONS.EDIT);

  const [customers, setCustomers] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const { page, limit, setPage, setLimit, resetPage } = usePagination(12);

  const [formOpen, setFormOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [detailCustomerId, setDetailCustomerId] = useState(null);

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await listCustomers({
        page,
        limit,
        search: debouncedSearch || undefined,
        isActive: statusFilter || undefined,
      });
      setCustomers(res.data || []);
      setMeta(res.meta || null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load customers.');
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, statusFilter]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  async function handleSaveCustomer(payload) {
    if (editingCustomer) {
      await updateCustomer(editingCustomer._id, payload);
    } else {
      await createCustomer(payload);
    }
    await fetchCustomers();
  }

  const columns = [
    {
      key: 'customerName',
      header: 'Customer Name',
      render: (row) => <strong>{row.customerName}</strong>,
    },
    {
      key: 'companyName',
      header: 'Company',
      render: (row) => row.companyName || '-',
    },
    {
      key: 'mobileNumber',
      header: 'Mobile',
      render: (row) => row.mobileNumber || '-',
    },
    {
      key: 'email',
      header: 'Email',
      render: (row) => row.email || '-',
    },
    {
      key: 'address',
      header: 'Address',
      render: (row) => row.address || '-',
    },
    {
      key: 'isActive',
      header: 'Status',
      render: (row) => <StatusBadge label={row.isActive ? 'Active' : 'Inactive'} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="customer-row-actions" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            title="View Details"
            aria-label="View Details"
            onClick={() => setDetailCustomerId(row._id)}
          >
            <Eye size={14} />
          </button>
          {canEdit && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              title="Edit Customer"
              aria-label="Edit Customer"
              onClick={() => {
                setEditingCustomer(row);
                setFormOpen(true);
              }}
            >
              <Edit2 size={14} />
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
          <h1 className="page-title">Customer Directory</h1>
          <p className="page-subtitle">
            Maintain customer contact profiles, order history, and ledger balance links.
          </p>
        </div>
        {canAdd && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingCustomer(null);
              setFormOpen(true);
            }}
          >
            <Plus size={16} /> Add Customer
          </button>
        )}
      </div>

      {error && <div className="alert-error customers-error">{error}</div>}

      <FilterBar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          resetPage();
        }}
        searchPlaceholder="Search customer, company, mobile, email..."
        filters={[
          {
            key: 'status',
            label: 'Status',
            value: statusFilter,
            onChange: (val) => {
              setStatusFilter(val);
              resetPage();
            },
            options: [
              { value: 'true', label: 'Active' },
              { value: 'false', label: 'Inactive' },
            ],
          },
        ]}
        onReset={() => {
          setSearch('');
          setStatusFilter('');
          resetPage();
        }}
      />

      <DataTable
        columns={columns}
        rows={customers}
        loading={loading}
        meta={meta}
        onPageChange={setPage}
        onLimitChange={(nextLimit) => {
          setLimit(nextLimit);
          resetPage();
        }}
        onRowClick={(row) => setDetailCustomerId(row._id)}
      />

      <CustomerFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSaveCustomer}
        initialCustomer={editingCustomer}
      />

      <CustomerDetailModal
        isOpen={Boolean(detailCustomerId)}
        onClose={() => setDetailCustomerId(null)}
        customerId={detailCustomerId}
      />
    </div>
  );
}
