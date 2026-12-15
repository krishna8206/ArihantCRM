import { useCallback, useEffect, useState } from 'react';
import { Plus, Eye, Edit2 } from 'lucide-react';
import { DataTable } from '../../components/common/DataTable';
import { FilterBar } from '../../components/common/FilterBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { VendorFormModal } from './VendorFormModal';
import { VendorDetailModal } from './VendorDetailModal';
import { useAuth } from '../../hooks/useAuth';
import { useDebounce } from '../../hooks/useDebounce';
import { usePagination } from '../../hooks/usePagination';
import { MODULES, PERMISSIONS } from '../../config/constants';
import { createVendor, listVendors, updateVendor } from '../../services/vendorService';
import './VendorsPage.css';

export function VendorsPage() {
  const { can } = useAuth();
  const canAdd = can(MODULES.VENDORS, PERMISSIONS.ADD);
  const canEdit = can(MODULES.VENDORS, PERMISSIONS.EDIT);

  const [vendors, setVendors] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const { page, limit, setPage, setLimit, resetPage } = usePagination(12);

  const [formOpen, setFormOpen] = useState(false);
  const [editingVendor, setEditingVendor] = useState(null);
  const [detailVendorId, setDetailVendorId] = useState(null);

  const fetchVendors = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await listVendors({
        page,
        limit,
        search: debouncedSearch || undefined,
        isActive: statusFilter || undefined,
      });
      setVendors(res.data || []);
      setMeta(res.meta || null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load vendors.');
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, statusFilter]);

  useEffect(() => {
    fetchVendors();
  }, [fetchVendors]);

  async function handleSaveVendor(payload) {
    if (editingVendor) {
      await updateVendor(editingVendor._id, payload);
    } else {
      await createVendor(payload);
    }
    await fetchVendors();
  }

  const columns = [
    {
      key: 'vendorName',
      header: 'Vendor Name',
      render: (row) => <strong>{row.vendorName}</strong>,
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
      key: 'activityCategory',
      header: 'Activity Category',
      render: (row) => <StatusBadge label={row.activityCategory || 'General'} variant="badge-new" />,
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
        <div className="vendor-row-actions" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            title="View Order History"
            aria-label="View Order History"
            onClick={() => setDetailVendorId(row._id)}
          >
            <Eye size={14} />
          </button>
          {canEdit && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              title="Edit Vendor"
              aria-label="Edit Vendor"
              onClick={() => {
                setEditingVendor(row);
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
          <h1 className="page-title">Vendor Management</h1>
          <p className="page-subtitle">
            Maintain vendor contacts, activity categories, and vendor-wise order history.
          </p>
        </div>
        {canAdd && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingVendor(null);
              setFormOpen(true);
            }}
          >
            <Plus size={16} /> Add Vendor
          </button>
        )}
      </div>

      {error && <div className="alert-error vendors-error">{error}</div>}

      <FilterBar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          resetPage();
        }}
        searchPlaceholder="Search vendor, company, mobile..."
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
        rows={vendors}
        loading={loading}
        meta={meta}
        onPageChange={setPage}
        onLimitChange={(nextLimit) => {
          setLimit(nextLimit);
          resetPage();
        }}
        onRowClick={(row) => setDetailVendorId(row._id)}
      />

      <VendorFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSaveVendor}
        initialVendor={editingVendor}
      />

      <VendorDetailModal
        isOpen={Boolean(detailVendorId)}
        onClose={() => setDetailVendorId(null)}
        vendorId={detailVendorId}
      />
    </div>
  );
}
