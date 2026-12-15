import { useCallback, useEffect, useState } from 'react';
import { Download, FileText } from 'lucide-react';
import { DataTable } from '../../components/common/DataTable';
import { FilterBar } from '../../components/common/FilterBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useAuth } from '../../hooks/useAuth';
import { useConfig } from '../../hooks/useConfig';
import { MODULES, PERMISSIONS } from '../../config/constants';
import { listVendors } from '../../services/vendorService';
import { listCustomers } from '../../services/customerService';
import { listLedgerAccounts } from '../../services/ledgerService';
import { fetchReport } from '../../services/reportService';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { triggerBlobDownload } from '../../utils/downloadHelper';
import './ReportsPage.css';

export function ReportsPage() {
  const { can } = useAuth();
  const { config } = useConfig();
  const categories = config.leadCategories;
  const stages = config.leadStages;
  const orderStatuses = config.orderStatuses;
  const canExport = can(MODULES.REPORTS, PERMISSIONS.EXPORT);

  const [reportType, setReportType] = useState('leads'); // leads | orders | ledger
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [vendors, setVendors] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [ledgerAccounts, setLedgerAccounts] = useState([]);

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [leadCategory, setLeadCategory] = useState('');
  const [leadStage, setLeadStage] = useState('');
  const [orderStatus, setOrderStatus] = useState('');
  const [vendorId, setVendorId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [accountType, setAccountType] = useState('');
  const [accountId, setAccountId] = useState('');
  const [transactionType, setTransactionType] = useState('');

  useEffect(() => {
    Promise.all([
      listVendors({ limit: 200 }).catch(() => ({ data: [] })),
      listCustomers({ limit: 200 }).catch(() => ({ data: [] })),
      listLedgerAccounts({ limit: 200 }).catch(() => ({ data: [] })),
    ]).then(([vRes, cRes, lRes]) => {
      setVendors(vRes.data || []);
      setCustomers(cRes.data || []);
      setLedgerAccounts(lRes.data || []);
    });
  }, []);

  const buildParams = useCallback(
    (format = 'json') => {
      const p = { format };
      if (startDate) p.startDate = startDate;
      if (endDate) p.endDate = endDate;
      if (reportType === 'leads') {
        if (leadCategory) p.leadCategory = leadCategory;
        if (leadStage) p.leadStage = leadStage;
      } else if (reportType === 'orders') {
        if (orderStatus) p.orderStatus = orderStatus;
        if (vendorId) p.vendorId = vendorId;
        if (customerName) p.customerName = customerName;
      } else if (reportType === 'ledger') {
        if (accountType) p.accountType = accountType;
        if (accountId) p.accountId = accountId;
        if (transactionType) p.transactionType = transactionType;
      }
      return p;
    },
    [
      reportType,
      startDate,
      endDate,
      leadCategory,
      leadStage,
      orderStatus,
      vendorId,
      customerName,
      accountType,
      accountId,
      transactionType,
    ]
  );

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchReport(reportType, buildParams('json'));
      setRecords(data?.records || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate report.');
    } finally {
      setLoading(false);
    }
  }, [reportType, buildParams]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  async function handleExport(format) {
    const blob = await fetchReport(reportType, buildParams(format));
    triggerBlobDownload(blob, `${reportType}-report.${format === 'excel' ? 'xlsx' : 'pdf'}`);
  }

  const columnsMap = {
    leads: [
      { key: 'leadName', header: 'Lead Name', render: (r) => <strong>{r.leadName}</strong> },
      { key: 'companyName', header: 'Company', render: (r) => r.companyName || '-' },
      { key: 'category', header: 'Category', render: (r) => <StatusBadge label={r.category} /> },
      {
        key: 'currentStage',
        header: 'Stage',
        render: (r) => <StatusBadge label={r.currentStage} variant="badge-new" />,
      },
      {
        key: 'responseTimeMinutes',
        header: 'Resp (mins)',
        render: (r) => r.responseTimeMinutes ?? '-',
      },
      {
        key: 'leadCreationDate',
        header: 'Created',
        render: (r) => formatDate(r.leadCreationDate),
      },
    ],
    orders: [
      { key: 'orderNumber', header: 'Order No.', render: (r) => <strong>{r.orderNumber}</strong> },
      { key: 'customerName', header: 'Customer' },
      {
        key: 'vendor',
        header: 'Vendor',
        render: (r) => r.assignedVendor?.vendorName || 'Unassigned',
      },
      {
        key: 'currentStatus',
        header: 'Status',
        render: (r) => <StatusBadge label={r.currentStatus} />,
      },
      {
        key: 'totalAmount',
        header: 'Amount',
        render: (r) => formatCurrency(r.pricingInformation?.totalAmount || 0),
      },
      { key: 'orderDate', header: 'Order Date', render: (r) => formatDate(r.orderDate) },
    ],
    ledger: [
      {
        key: 'transactionDate',
        header: 'Date',
        render: (r) => formatDate(r.transactionDate),
      },
      {
        key: 'account',
        header: 'Account',
        render: (r) => <strong>{r.ledgerAccount?.accountName || '-'}</strong>,
      },
      {
        key: 'type',
        header: 'Type',
        render: (r) => <StatusBadge label={r.ledgerAccount?.accountType || '-'} />,
      },
      { key: 'description', header: 'Description' },
      {
        key: 'debitAmount',
        header: 'Debit',
        render: (r) => (r.debitAmount ? formatCurrency(r.debitAmount) : '-'),
      },
      {
        key: 'creditAmount',
        header: 'Credit',
        render: (r) => (r.creditAmount ? formatCurrency(r.creditAmount) : '-'),
      },
      {
        key: 'runningBalance',
        header: 'Balance',
        render: (r) => <strong>{formatCurrency(r.runningBalance)}</strong>,
      },
    ],
  };

  const moduleFilters =
    reportType === 'leads'
      ? [
          {
            key: 'leadCategory',
            label: 'Categories',
            value: leadCategory,
            onChange: setLeadCategory,
            options: categories,
          },
          {
            key: 'leadStage',
            label: 'Stages',
            value: leadStage,
            onChange: setLeadStage,
            options: stages,
          },
        ]
      : reportType === 'orders'
        ? [
            {
              key: 'orderStatus',
              label: 'Statuses',
              value: orderStatus,
              onChange: setOrderStatus,
              options: orderStatuses,
            },
            {
              key: 'vendorId',
              label: 'Vendors',
              value: vendorId,
              onChange: setVendorId,
              options: vendors.map((v) => ({ value: v._id, label: v.vendorName })),
            },
            {
              key: 'customerName',
              label: 'Customers',
              value: customerName,
              onChange: setCustomerName,
              options: customers.map((c) => ({
                value: c.customerName,
                label: c.companyName ? `${c.customerName} — ${c.companyName}` : c.customerName,
              })),
            },
          ]
        : [
            {
              key: 'accountType',
              label: 'Account Types',
              value: accountType,
              onChange: setAccountType,
              options: ['Customer', 'Vendor'],
            },
            {
              key: 'accountId',
              label: 'Accounts',
              value: accountId,
              onChange: setAccountId,
              options: ledgerAccounts.map((a) => ({
                value: a._id,
                label: `${a.accountName} (${a.accountType})`,
              })),
            },
            {
              key: 'transactionType',
              label: 'Tx Types',
              value: transactionType,
              onChange: setTransactionType,
              options: [
                { value: 'debit', label: 'Debit' },
                { value: 'credit', label: 'Credit' },
              ],
            },
          ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Business Performance Reports</h1>
          <p className="page-subtitle">
            Filter and export Lead, Order, and Ledger performance reports in PDF or Excel.
          </p>
        </div>

        {canExport && (
          <div className="reports-export-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => handleExport('pdf')}
            >
              <FileText size={15} /> Export PDF
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => handleExport('excel')}
            >
              <Download size={15} /> Export Excel
            </button>
          </div>
        )}
      </div>

      <div className="reports-tabs">
        {[
          { key: 'leads', label: 'Lead Report' },
          { key: 'orders', label: 'Order Report' },
          { key: 'ledger', label: 'Ledger Report' },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            className={`reports-tab-btn ${reportType === t.key ? 'reports-tab-active' : ''}`}
            onClick={() => setReportType(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && <div className="alert-error reports-error">{error}</div>}

      <FilterBar
        filters={[
          { key: 'startDate', label: 'From', type: 'date', value: startDate, onChange: setStartDate },
          { key: 'endDate', label: 'To', type: 'date', value: endDate, onChange: setEndDate },
          ...moduleFilters,
        ]}
        onReset={() => {
          setStartDate('');
          setEndDate('');
          setLeadCategory('');
          setLeadStage('');
          setOrderStatus('');
          setVendorId('');
          setCustomerName('');
          setAccountType('');
          setAccountId('');
          setTransactionType('');
        }}
      />

      <DataTable columns={columnsMap[reportType]} rows={records} loading={loading} />
    </div>
  );
}
