import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Eye, Edit2, ArrowDownLeft, ArrowUpRight, BookOpen, Receipt, MessageSquare, Mail } from 'lucide-react';
import { DataTable } from '../../components/common/DataTable';
import { FilterBar } from '../../components/common/FilterBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { KpiCard } from '../../components/common/KpiCard';
import { WhatsAppModal } from '../../components/communication/WhatsAppModal';
import { EmailModal } from '../../components/communication/EmailModal';
import { LedgerAccountModal } from './LedgerAccountModal';
import { TransactionModal } from './TransactionModal';
import { useAuth } from '../../hooks/useAuth';
import { useDebounce } from '../../hooks/useDebounce';
import { usePagination } from '../../hooks/usePagination';
import { MODULES, PAYMENT_MODES, PERMISSIONS } from '../../config/constants';
import { listVendors } from '../../services/vendorService';
import { listOrders } from '../../services/orderService';
import {
  createLedgerAccount,
  getLedgerSummary,
  listLedgerAccounts,
  listTransactions,
  recordTransaction,
  updateLedgerAccount,
} from '../../services/ledgerService';
import { formatCurrency, formatDate } from '../../utils/formatters';
import './LedgerOverviewPage.css';

export function LedgerOverviewPage() {
  const navigate = useNavigate();
  const { can } = useAuth();
  const canAdd = can(MODULES.LEDGER, PERMISSIONS.ADD);
  const canEdit = can(MODULES.LEDGER, PERMISSIONS.EDIT);
  const canSendComm = can(MODULES.COMMUNICATIONS, PERMISSIONS.ADD);

  const [tab, setTab] = useState('all'); // all | Customer | Vendor | transactions
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkWaOpen, setBulkWaOpen] = useState(false);
  const [bulkEmailOpen, setBulkEmailOpen] = useState(false);
  const [summary, setSummary] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [orders, setOrders] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [paymentModeFilter, setPaymentModeFilter] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const { page, limit, setPage, setLimit, resetPage } = usePagination(12);

  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);
  const [txAccount, setTxAccount] = useState(null);

  const fetchLedgerData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [sumData, vendorsRes, ordersRes] = await Promise.all([
        getLedgerSummary(),
        listVendors({ limit: 200 }).catch(() => ({ data: [] })),
        listOrders({ limit: 100 }).catch(() => ({ data: [] })),
      ]);
      setSummary(sumData);
      setVendors(vendorsRes.data || []);
      setOrders(ordersRes.data || []);

      if (tab === 'transactions') {
        const txRes = await listTransactions({
          page,
          limit,
          paymentMode: paymentModeFilter || undefined,
        });
        setTransactions(txRes.data || []);
        setMeta(txRes.meta || null);
      } else {
        const accRes = await listLedgerAccounts({
          page,
          limit,
          accountType: tab === 'all' ? undefined : tab,
          search: debouncedSearch || undefined,
          isActive: statusFilter || undefined,
        });
        setAccounts(accRes.data || []);
        setMeta(accRes.meta || null);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load ledger data.');
    } finally {
      setLoading(false);
    }
  }, [tab, page, limit, debouncedSearch, statusFilter, paymentModeFilter]);

  useEffect(() => {
    fetchLedgerData();
  }, [fetchLedgerData]);

  async function handleSaveAccount(payload) {
    if (editingAccount) {
      await updateLedgerAccount(editingAccount._id, payload);
    } else {
      await createLedgerAccount(payload);
    }
    await fetchLedgerData();
  }

  function toggleSelect(id) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  const accountColumns = [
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
      key: 'accountName',
      header: 'Account Name',
      render: (row) => <strong>{row.accountName}</strong>,
    },
    {
      key: 'accountType',
      header: 'Type',
      render: (row) => (
        <StatusBadge
          label={row.accountType}
          variant={row.accountType === 'Customer' ? 'badge-new' : 'badge-warm'}
        />
      ),
    },
    {
      key: 'mobileNumber',
      header: 'Mobile',
      render: (row) => row.mobileNumber || '-',
    },
    {
      key: 'totalDebit',
      header: 'Total Debit',
      render: (row) => formatCurrency(row.totalDebit),
    },
    {
      key: 'totalCredit',
      header: 'Total Credit',
      render: (row) => formatCurrency(row.totalCredit),
    },
    {
      key: 'currentBalance',
      header: 'Balance',
      render: (row) => {
        const bal = Number(row.currentBalance || 0);
        let statusLabel = 'Settled';
        let variant = 'badge-converted';
        if (bal > 0) {
          statusLabel = row.accountType === 'Customer' ? 'Receivable' : 'Payable';
          variant = 'badge-hot';
        } else if (bal < 0) {
          statusLabel = row.accountType === 'Customer' ? 'Advance' : 'Advance Paid';
          variant = 'badge-new';
        }
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <strong>{formatCurrency(bal)}</strong>
            <StatusBadge label={statusLabel} variant={variant} />
          </div>
        );
      },
    },
    {
      key: 'lastTransactionAt',
      header: 'Last Tx',
      render: (row) => formatDate(row.lastTransactionAt),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="ledger-row-actions" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            title="View Statement"
            aria-label="View Statement"
            onClick={() => navigate(`/ledger/accounts/${row._id}`)}
          >
            <Eye size={14} />
          </button>
          {canAdd && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              title="Record Transaction"
              aria-label="Record Transaction"
              onClick={() => setTxAccount(row)}
            >
              <Receipt size={14} />
            </button>
          )}
          {canEdit && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              title="Edit Account"
              aria-label="Edit Account"
              onClick={() => {
                setEditingAccount(row);
                setAccountModalOpen(true);
              }}
            >
              <Edit2 size={14} />
            </button>
          )}
        </div>
      ),
    },
  ];

  const txColumns = [
    {
      key: 'transactionDate',
      header: 'Date',
      render: (row) => formatDate(row.transactionDate),
    },
    {
      key: 'account',
      header: 'Account',
      render: (row) => <strong>{row.ledgerAccount?.accountName || '-'}</strong>,
    },
    {
      key: 'accountType',
      header: 'Type',
      render: (row) => <StatusBadge label={row.ledgerAccount?.accountType || '-'} />,
    },
    { key: 'description', header: 'Description' },
    { key: 'paymentMode', header: 'Mode' },
    {
      key: 'debitAmount',
      header: 'Debit',
      render: (row) => (row.debitAmount ? formatCurrency(row.debitAmount) : '-'),
    },
    {
      key: 'creditAmount',
      header: 'Credit',
      render: (row) => (row.creditAmount ? formatCurrency(row.creditAmount) : '-'),
    },
    {
      key: 'runningBalance',
      header: 'Balance',
      render: (row) => <strong>{formatCurrency(row.runningBalance)}</strong>,
    },
  ];

  const tabs = [
    { key: 'all', label: 'All Accounts' },
    { key: 'Customer', label: 'Customer Ledgers' },
    { key: 'Vendor', label: 'Vendor Ledgers' },
    { key: 'transactions', label: 'All Transactions' },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Ledger Management</h1>
          <p className="page-subtitle">
            Manage customer &amp; vendor accounts, debit/credit entries, and PDF/Excel statements.
          </p>
        </div>

        {canAdd && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingAccount(null);
              setAccountModalOpen(true);
            }}
          >
            <Plus size={16} /> Create Ledger Account
          </button>
        )}
      </div>

      {summary && (
        <div className="ledger-kpi-grid">
          <KpiCard
            title="Total Receivables"
            value={formatCurrency(summary.totalReceivables)}
            subtitle={`${summary.customerSummary?.accountCount || 0} customer accounts`}
            icon={ArrowDownLeft}
            tone="success"
          />
          <KpiCard
            title="Total Payables"
            value={formatCurrency(summary.totalPayables)}
            subtitle={`${summary.vendorSummary?.accountCount || 0} vendor accounts`}
            icon={ArrowUpRight}
            tone="danger"
          />
          <KpiCard
            title="Customer Credit Total"
            value={formatCurrency(summary.customerSummary?.totalCredit || 0)}
            icon={BookOpen}
            tone="primary"
          />
          <KpiCard
            title="Vendor Debit Total"
            value={formatCurrency(summary.vendorSummary?.totalDebit || 0)}
            icon={BookOpen}
            tone="warning"
          />
        </div>
      )}

      {error && <div className="alert-error ledger-error">{error}</div>}

      <div className="ledger-tabs">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            className={`ledger-tab-btn ${tab === t.key ? 'ledger-tab-active' : ''}`}
            onClick={() => {
              setTab(t.key);
              resetPage();
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'transactions' ? (
        <FilterBar
          filters={[
            {
              key: 'paymentMode',
              label: 'Payment Modes',
              value: paymentModeFilter,
              onChange: (val) => {
                setPaymentModeFilter(val);
                resetPage();
              },
              options: PAYMENT_MODES,
            },
          ]}
          onReset={() => {
            setPaymentModeFilter('');
            resetPage();
          }}
        />
      ) : (
        <FilterBar
          searchValue={search}
          onSearchChange={(val) => {
            setSearch(val);
            resetPage();
          }}
          searchPlaceholder="Search account, company, mobile..."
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
          actions={
            canSendComm &&
            selectedIds.length > 0 && (
              <div className="ledger-bulk-bar">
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
      )}

      <DataTable
        columns={tab === 'transactions' ? txColumns : accountColumns}
        rows={tab === 'transactions' ? transactions : accounts}
        loading={loading}
        meta={meta}
        onPageChange={setPage}
        onLimitChange={(nextLimit) => {
          setLimit(nextLimit);
          resetPage();
        }}
        onRowClick={
          tab === 'transactions' ? null : (row) => navigate(`/ledger/accounts/${row._id}`)
        }
      />

      <LedgerAccountModal
        isOpen={accountModalOpen}
        onClose={() => setAccountModalOpen(false)}
        onSubmit={handleSaveAccount}
        initialAccount={editingAccount}
        vendors={vendors}
      />

      <TransactionModal
        isOpen={Boolean(txAccount)}
        onClose={() => setTxAccount(null)}
        account={txAccount}
        orders={orders}
        onSubmit={async (payload) => {
          await recordTransaction(payload);
          await fetchLedgerData();
        }}
      />

      <WhatsAppModal
        isOpen={bulkWaOpen}
        onClose={() => setBulkWaOpen(false)}
        entityType="LedgerAccount"
        entityIds={selectedIds}
        onSuccess={() => setSelectedIds([])}
      />

      <EmailModal
        isOpen={bulkEmailOpen}
        onClose={() => setBulkEmailOpen(false)}
        entityType="LedgerAccount"
        entityIds={selectedIds}
        onSuccess={() => setSelectedIds([])}
      />
    </div>
  );
}
