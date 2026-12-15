import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Download, FileText, Plus, Edit2, BookOpen } from 'lucide-react';
import { Loader } from '../../components/common/Loader';
import { KpiCard } from '../../components/common/KpiCard';
import { DataTable } from '../../components/common/DataTable';
import { FilterBar } from '../../components/common/FilterBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LedgerAccountModal } from './LedgerAccountModal';
import { TransactionModal } from './TransactionModal';
import { CommunicationTimeline } from '../../components/communication/CommunicationTimeline';
import { useAuth } from '../../hooks/useAuth';
import { MODULES, PERMISSIONS } from '../../config/constants';
import { listOrders } from '../../services/orderService';
import {
  exportStatementExcel,
  exportStatementPdf,
  getLedgerAccountById,
  recordTransaction,
  updateLedgerAccount,
} from '../../services/ledgerService';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { triggerBlobDownload } from '../../utils/downloadHelper';
import './LedgerAccountDetailPage.css';

export function LedgerAccountDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { can } = useAuth();
  const canAdd = can(MODULES.LEDGER, PERMISSIONS.ADD);
  const canEdit = can(MODULES.LEDGER, PERMISSIONS.EDIT);
  const canExport = can(MODULES.LEDGER, PERMISSIONS.EXPORT);

  const [detail, setDetail] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);

  const fetchAccountDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [data, ordersRes] = await Promise.all([
        getLedgerAccountById(id, {
          startDate: startDate || undefined,
          endDate: endDate || undefined,
        }),
        listOrders({ limit: 100 }).catch(() => ({ data: [] })),
      ]);
      setDetail(data);
      setOrders(ordersRes.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load ledger account.');
    } finally {
      setLoading(false);
    }
  }, [id, startDate, endDate]);

  useEffect(() => {
    fetchAccountDetail();
  }, [fetchAccountDetail]);

  async function handleExportExcel() {
    const blob = await exportStatementExcel(id, {
      startDate: startDate || undefined,
      endDate: endDate || undefined,
    });
    triggerBlobDownload(blob, `ledger-${id}.xlsx`);
  }

  async function handleExportPdf() {
    const blob = await exportStatementPdf(id, {
      startDate: startDate || undefined,
      endDate: endDate || undefined,
    });
    triggerBlobDownload(blob, `ledger-${id}.pdf`);
  }

  if (loading && !detail) {
    return (
      <div className="card">
        <Loader />
      </div>
    );
  }

  if (!detail?.account) {
    return <div className="alert-error">{error || 'Ledger account not found.'}</div>;
  }

  const { account, transactions } = detail;

  const columns = [
    {
      key: 'transactionDate',
      header: 'Date',
      render: (row) => formatDate(row.transactionDate),
    },
    {
      key: 'transactionReference',
      header: 'Reference',
      render: (row) => row.transactionReference || '-',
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
      header: 'Running Balance',
      render: (row) => <strong>{formatCurrency(row.runningBalance)}</strong>,
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div className="ledger-detail-title-row">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => navigate('/ledger')}
          >
            <ArrowLeft size={14} /> Back
          </button>
          <div>
            <div className="ledger-detail-name-line">
              <h1 className="page-title">{account.accountName}</h1>
              <StatusBadge
                label={account.accountType}
                variant={account.accountType === 'Customer' ? 'badge-new' : 'badge-warm'}
              />
            </div>
            <p className="page-subtitle">
              {account.companyName || account.accountType}
              {account.mobileNumber ? ` • ${account.mobileNumber}` : ''}
              {account.email ? ` • ${account.email}` : ''}
            </p>
          </div>
        </div>

        <div className="ledger-detail-actions">
          {canExport && (
            <>
              <button type="button" className="btn btn-secondary" onClick={handleExportPdf}>
                <FileText size={15} /> Export PDF
              </button>
              <button type="button" className="btn btn-secondary" onClick={handleExportExcel}>
                <Download size={15} /> Export Excel
              </button>
            </>
          )}
          {canEdit && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setEditModalOpen(true)}
            >
              <Edit2 size={15} /> Edit
            </button>
          )}
          {canAdd && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setTxModalOpen(true)}
            >
              <Plus size={16} /> Record Transaction
            </button>
          )}
        </div>
      </div>

      {error && <div className="alert-error ledger-detail-error">{error}</div>}

      <div className="ledger-detail-kpi-grid">
        <KpiCard
          title="Opening Balance"
          value={formatCurrency(account.openingBalance)}
          icon={BookOpen}
          tone="primary"
        />
        <KpiCard
          title="Total Debit"
          value={formatCurrency(account.totalDebit)}
          icon={BookOpen}
          tone="warning"
        />
        <KpiCard
          title="Total Credit"
          value={formatCurrency(account.totalCredit)}
          icon={BookOpen}
          tone="success"
        />
        <KpiCard
          title="Current Balance"
          value={formatCurrency(account.currentBalance)}
          subtitle={account.accountType === 'Customer' ? 'Receivable' : 'Payable'}
          icon={BookOpen}
          tone="danger"
        />
      </div>

      <FilterBar
        filters={[
          {
            key: 'startDate',
            label: 'From Date',
            type: 'date',
            value: startDate,
            onChange: setStartDate,
          },
          {
            key: 'endDate',
            label: 'To Date',
            type: 'date',
            value: endDate,
            onChange: setEndDate,
          },
        ]}
        onReset={() => {
          setStartDate('');
          setEndDate('');
        }}
      />

      <DataTable
        columns={columns}
        rows={transactions}
        loading={loading}
        emptyTitle="No transactions recorded"
        emptyDescription="Click 'Record Transaction' to add a debit or credit entry."
      />

      <CommunicationTimeline
        entityType="LedgerAccount"
        entityId={account._id}
        defaultPhone={account.mobileNumber}
        defaultEmail={account.email}
      />

      <TransactionModal
        isOpen={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        account={account}
        orders={orders}
        onSubmit={async (payload) => {
          await recordTransaction(payload);
          await fetchAccountDetail();
        }}
      />

      <LedgerAccountModal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        initialAccount={account}
        onSubmit={async (payload) => {
          await updateLedgerAccount(id, payload);
          await fetchAccountDetail();
        }}
      />
    </div>
  );
}
