import { useCallback, useEffect, useState } from 'react';
import { UserPlus, Edit2, Power } from 'lucide-react';
import { AdminLayoutTabs } from './AdminLayoutTabs';
import { UserFormModal } from './UserFormModal';
import { DataTable } from '../../components/common/DataTable';
import { FilterBar } from '../../components/common/FilterBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useAuth } from '../../hooks/useAuth';
import { useDebounce } from '../../hooks/useDebounce';
import { usePagination } from '../../hooks/usePagination';
import { MODULES, PERMISSIONS } from '../../config/constants';
import { createUser, listRoles, listUsers, updateUser } from '../../services/adminService';
import { formatDateTime } from '../../utils/formatters';
import './UsersManagementPage.css';

export function UsersManagementPage() {
  const { can } = useAuth();
  const canAdd = can(MODULES.ADMIN, PERMISSIONS.ADD);
  const canEdit = can(MODULES.ADMIN, PERMISSIONS.EDIT);

  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const { page, limit, setPage, setLimit, resetPage } = usePagination(12);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);

  const fetchUsersAndRoles = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [usersRes, rolesData] = await Promise.all([
        listUsers({
          page,
          limit,
          search: debouncedSearch || undefined,
          roleId: roleFilter || undefined,
          isActive: statusFilter || undefined,
        }),
        listRoles(),
      ]);
      setUsers(usersRes.data || []);
      setMeta(usersRes.meta || null);
      setRoles(rolesData || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, roleFilter, statusFilter]);

  useEffect(() => {
    fetchUsersAndRoles();
  }, [fetchUsersAndRoles]);

  async function handleSaveUser(payload) {
    if (editingUser) {
      await updateUser(editingUser._id, payload);
    } else {
      await createUser(payload);
    }
    await fetchUsersAndRoles();
  }

  async function handleToggleActive(user) {
    await updateUser(user._id, { isActive: !user.isActive });
    await fetchUsersAndRoles();
  }

  const columns = [
    {
      key: 'name',
      header: 'Name',
      render: (row) => <strong>{row.name}</strong>,
    },
    {
      key: 'email',
      header: 'Email',
      render: (row) => row.email || '-',
    },
    { key: 'mobile', header: 'Mobile', render: (row) => row.mobile || '-' },
    { key: 'role', header: 'Role', render: (row) => row.role?.name || '-' },
    {
      key: 'isActive',
      header: 'Status',
      render: (row) => <StatusBadge label={row.isActive ? 'Active' : 'Inactive'} />,
    },
    {
      key: 'lastLoginAt',
      header: 'Last Login',
      render: (row) => formatDateTime(row.lastLoginAt),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) =>
        canEdit ? (
          <div className="user-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setEditingUser(row);
                setModalOpen(true);
              }}
            >
              <Edit2 size={13} /> Edit
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => handleToggleActive(row)}
              title={row.isActive ? 'Deactivate' : 'Activate'}
            >
              <Power size={13} /> {row.isActive ? 'Disable' : 'Enable'}
            </button>
          </div>
        ) : (
          '-'
        ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Panel — User Management</h1>
          <p className="page-subtitle">
            Manage software accounts, role assignments, and module access permissions.
          </p>
        </div>
        {canAdd && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingUser(null);
              setModalOpen(true);
            }}
          >
            <UserPlus size={16} /> Add User
          </button>
        )}
      </div>

      <AdminLayoutTabs />

      {error && <div className="alert-error users-error">{error}</div>}

      <FilterBar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          resetPage();
        }}
        searchPlaceholder="Search by name, email, or mobile..."
        filters={[
          {
            key: 'role',
            label: 'Roles',
            value: roleFilter,
            onChange: (val) => {
              setRoleFilter(val);
              resetPage();
            },
            options: roles.map((r) => ({ value: r._id, label: r.name })),
          },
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
          setRoleFilter('');
          setStatusFilter('');
          resetPage();
        }}
      />

      <DataTable
        columns={columns}
        rows={users}
        loading={loading}
        meta={meta}
        onPageChange={setPage}
        onLimitChange={(nextLimit) => {
          setLimit(nextLimit);
          resetPage();
        }}
      />

      <UserFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveUser}
        roles={roles}
        initialUser={editingUser}
      />
    </div>
  );
}
