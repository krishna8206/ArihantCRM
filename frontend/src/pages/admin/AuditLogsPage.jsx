import { useCallback, useEffect, useState } from 'react';
import { DataTable } from '../../components/common/DataTable';
import { FilterBar } from '../../components/common/FilterBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { usePagination } from '../../hooks/usePagination';
import { listAuditLogs, listUsers } from '../../services/adminService';
import { formatDateTime } from '../../utils/formatters';
import { MODULES } from '../../config/constants';
import './AuditLogsPage.css';

function formatAuditDetails(details) {
  if (!details || typeof details !== 'object') return '-';
  const entries = Object.entries(details).filter(
    ([, val]) => val !== undefined && val !== null && val !== ''
  );
  if (!entries.length) return '-';

  return entries
    .map(([key, val]) => {
      const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase());
      const formatted = typeof val === 'object' ? JSON.stringify(val) : String(val);
      return `${label}: ${formatted}`;
    })
    .join(' • ');
}

export function AuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('');
  const [actorFilter, setActorFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const { page, limit, setPage, resetPage } = usePagination(15);

  useEffect(() => {
    listUsers({ limit: 100 })
      .then((res) => setUsers(res.data || []))
      .catch(() => setUsers([]));
  }, []);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listAuditLogs({
        page,
        limit,
        search: search || undefined,
        module: moduleFilter || undefined,
        actor: actorFilter || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      setLogs(res.data || []);
      setMeta(res.meta || null);
    } finally {
      setLoading(false);
    }
  }, [page, limit, search, moduleFilter, actorFilter, startDate, endDate]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const columns = [
    {
      key: 'createdAt',
      header: 'Timestamp',
      render: (row) => formatDateTime(row.createdAt),
    },
    {
      key: 'actor',
      header: 'User',
      render: (row) => row.actor?.name || row.actor?.email || 'System',
    },
    {
      key: 'module',
      header: 'Module',
      render: (row) => <StatusBadge label={row.module} variant="badge-new" />,
    },
    { key: 'action', header: 'Action' },
    {
      key: 'details',
      header: 'Details',
      render: (row) => (
        <span className="audit-details-text">{formatAuditDetails(row.details)}</span>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Activity Log</h1>
          <p className="page-subtitle">
            Permanent audit trail of every user and admin action across all CRM modules.
          </p>
        </div>
      </div>

      <FilterBar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          resetPage();
        }}
        searchPlaceholder="Search action, lead, order, customer..."
        filters={[
          {
            key: 'module',
            label: 'Modules',
            value: moduleFilter,
            onChange: (val) => {
              setModuleFilter(val);
              resetPage();
            },
            options: Object.values(MODULES),
          },
          {
            key: 'actor',
            label: 'Users',
            value: actorFilter,
            onChange: (val) => {
              setActorFilter(val);
              resetPage();
            },
            options: users.map((u) => ({ value: u._id, label: u.name })),
          },
          {
            key: 'startDate',
            type: 'date',
            label: 'From Date',
            value: startDate,
            onChange: (val) => {
              setStartDate(val);
              resetPage();
            },
          },
          {
            key: 'endDate',
            type: 'date',
            label: 'To Date',
            value: endDate,
            onChange: (val) => {
              setEndDate(val);
              resetPage();
            },
          },
        ]}
        onReset={() => {
          setSearch('');
          setModuleFilter('');
          setActorFilter('');
          setStartDate('');
          setEndDate('');
          resetPage();
        }}
      />

      <DataTable
        columns={columns}
        rows={logs}
        loading={loading}
        meta={meta}
        onPageChange={setPage}
      />
    </div>
  );
}
