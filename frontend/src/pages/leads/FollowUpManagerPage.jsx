import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Clock, AlertTriangle, Eye } from 'lucide-react';
import { DataTable } from '../../components/common/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { FollowUpDetailModal } from './FollowUpDetailModal';
import { useAuth } from '../../hooks/useAuth';
import { usePagination } from '../../hooks/usePagination';
import { MODULES, PERMISSIONS } from '../../config/constants';
import { listFollowUps, updateFollowUp } from '../../services/followUpService';
import { formatDate } from '../../utils/formatters';
import './FollowUpManagerPage.css';

export function FollowUpManagerPage() {
  const navigate = useNavigate();
  const { can } = useAuth();
  const canEdit = can(MODULES.LEADS, PERMISSIONS.EDIT);

  const [bucket, setBucket] = useState('upcoming');
  const [followUps, setFollowUps] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const { page, limit, setPage, setLimit, resetPage } = usePagination(12);

  const [completingItem, setCompletingItem] = useState(null);
  const [completionRemarks, setCompletionRemarks] = useState('');
  const [selectedFollowUp, setSelectedFollowUp] = useState(null);

  const fetchFollowUps = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit };
      if (bucket === 'upcoming' || bucket === 'overdue') {
        params.bucket = bucket;
      } else if (bucket === 'Completed') {
        params.status = 'Completed';
      }
      const res = await listFollowUps(params);
      setFollowUps(res.data || []);
      setMeta(res.meta || null);
    } finally {
      setLoading(false);
    }
  }, [bucket, page, limit]);

  useEffect(() => {
    fetchFollowUps();
  }, [fetchFollowUps]);

  async function handleComplete(e) {
    e.preventDefault();
    if (!completingItem) return;
    await updateFollowUp(completingItem._id, {
      status: 'Completed',
      completionRemarks,
    });
    setCompletingItem(null);
    setCompletionRemarks('');
    await fetchFollowUps();
  }

  const columns = [
    {
      key: 'lead',
      header: 'Lead Name',
      render: (row) => <strong>{row.lead?.leadName || '-'}</strong>,
    },
    {
      key: 'company',
      header: 'Company',
      render: (row) => row.lead?.companyName || '-',
    },
    {
      key: 'mobile',
      header: 'Mobile',
      render: (row) => row.lead?.mobileNumber || '-',
    },
    {
      key: 'scheduledDate',
      header: 'Scheduled Date',
      render: (row) => {
        const isOverdue =
          row.status === 'Pending' && new Date(row.scheduledDate) < new Date();
        return (
          <div className="followup-date-cell">
            <span>{formatDate(row.scheduledDate)}</span>
            {isOverdue && <StatusBadge label="Overdue" variant="badge-hot" />}
          </div>
        );
      },
    },
    {
      key: 'nextRequirement',
      header: 'Next Requirement',
      render: (row) => row.nextRequirement || '-',
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge label={row.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="followup-actions" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            title="View Details"
            aria-label="View Details"
            onClick={() => setSelectedFollowUp(row)}
          >
            <Eye size={14} />
          </button>
          {row.lead?._id && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => navigate(`/leads/${row.lead._id}`)}
            >
              Open Lead
            </button>
          )}
          {canEdit && row.status === 'Pending' && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setCompletingItem(row)}
            >
              <CheckCircle2 size={13} /> Complete
            </button>
          )}
        </div>
      ),
    },
  ];

  const tabs = [
    { key: 'upcoming', label: 'Upcoming', icon: Clock },
    { key: 'overdue', label: 'Overdue', icon: AlertTriangle },
    { key: 'Completed', label: 'Completed', icon: CheckCircle2 },
    { key: 'all', label: 'All Records', icon: Clock },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Follow-Up &amp; Reminder Manager</h1>
          <p className="page-subtitle">
            Track upcoming follow-ups, highlight overdue leads, and log completion remarks.
          </p>
        </div>
      </div>

      <div className="followup-tabs">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              type="button"
              className={`followup-tab-btn ${bucket === tab.key ? 'followup-tab-active' : ''}`}
              onClick={() => {
                setBucket(tab.key);
                resetPage();
              }}
            >
              <Icon size={15} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <DataTable
        columns={columns}
        rows={followUps}
        loading={loading}
        meta={meta}
        onPageChange={setPage}
        onLimitChange={(nextLimit) => {
          setLimit(nextLimit);
          resetPage();
        }}
        onRowClick={(row) => setSelectedFollowUp(row)}
      />

      <FollowUpDetailModal
        isOpen={Boolean(selectedFollowUp)}
        onClose={() => setSelectedFollowUp(null)}
        followUp={selectedFollowUp}
        canEdit={canEdit}
        onMarkComplete={async (followUpId, remarks) => {
          await updateFollowUp(followUpId, { status: 'Completed', completionRemarks: remarks });
          await fetchFollowUps();
        }}
      />

      <Modal
        isOpen={Boolean(completingItem)}
        onClose={() => setCompletingItem(null)}
        title="Complete Follow-Up"
        size="sm"
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setCompletingItem(null)}
            >
              Cancel
            </button>
            <button type="submit" form="complete-followup-form" className="btn btn-primary">
              Mark Completed
            </button>
          </>
        }
      >
        <form id="complete-followup-form" className="followup-complete-form" onSubmit={handleComplete}>
          <div className="form-field">
            <label className="form-label">Completion Remarks</label>
            <textarea
              className="form-textarea"
              rows={3}
              value={completionRemarks}
              onChange={(e) => setCompletionRemarks(e.target.value)}
              placeholder="Summary of call / discussion..."
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
