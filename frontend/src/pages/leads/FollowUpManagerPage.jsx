import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Clock, AlertTriangle, Eye, Plus, XCircle } from 'lucide-react';
import { DataTable } from '../../components/common/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { GlassSelect } from '../../components/common/GlassSelect';
import { FollowUpDetailModal } from './FollowUpDetailModal';
import { useAuth } from '../../hooks/useAuth';
import { usePagination } from '../../hooks/usePagination';
import { MODULES, PERMISSIONS } from '../../config/constants';
import { createFollowUp, listFollowUps, updateFollowUp } from '../../services/followUpService';
import { listLeads } from '../../services/leadService';
import { formatDate, getFollowUpScheduleState } from '../../utils/formatters';
import './FollowUpManagerPage.css';

export function FollowUpManagerPage() {
  const navigate = useNavigate();
  const { can } = useAuth();
  const canAdd = can(MODULES.LEADS, PERMISSIONS.ADD);
  const canEdit = can(MODULES.LEADS, PERMISSIONS.EDIT);

  const [bucket, setBucket] = useState('upcoming');
  const [followUps, setFollowUps] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const { page, limit, setPage, setLimit, resetPage } = usePagination(12);

  const [completingItem, setCompletingItem] = useState(null);
  const [completionRemarks, setCompletionRemarks] = useState('');
  const [selectedFollowUp, setSelectedFollowUp] = useState(null);

  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [leads, setLeads] = useState([]);
  const [scheduleForm, setScheduleForm] = useState({
    leadId: '',
    scheduledDate: '',
    nextRequirement: '',
    remarks: '',
  });
  const [scheduleError, setScheduleError] = useState('');
  const [scheduleSubmitting, setScheduleSubmitting] = useState(false);

  const fetchFollowUps = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit };
      if (bucket === 'upcoming' || bucket === 'overdue') {
        params.bucket = bucket;
      } else if (bucket === 'Completed' || bucket === 'Cancelled') {
        params.status = bucket;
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

  async function openScheduleModal() {
    setScheduleError('');
    setScheduleForm({ leadId: '', scheduledDate: '', nextRequirement: '', remarks: '' });
    setScheduleOpen(true);
    try {
      const res = await listLeads({ limit: 100 });
      setLeads(res.data || []);
    } catch {
      setLeads([]);
    }
  }

  async function handleScheduleSubmit(e) {
    e.preventDefault();
    if (!scheduleForm.leadId) {
      setScheduleError('Please select a lead.');
      return;
    }
    setScheduleError('');
    setScheduleSubmitting(true);
    try {
      await createFollowUp(scheduleForm);
      setScheduleOpen(false);
      await fetchFollowUps();
    } catch (err) {
      setScheduleError(err.response?.data?.message || 'Failed to schedule follow-up.');
    } finally {
      setScheduleSubmitting(false);
    }
  }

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
        const scheduleState = getFollowUpScheduleState(row.scheduledDate, row.status);
        return (
          <div className="followup-date-cell">
            <span>{formatDate(row.scheduledDate)}</span>
            {scheduleState === 'overdue' && <StatusBadge label="Overdue" variant="badge-hot" />}
            {scheduleState === 'today' && <StatusBadge label="Due Today" variant="badge-warm" />}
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
    { key: 'Cancelled', label: 'Cancelled', icon: XCircle },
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
        {canAdd && (
          <button type="button" className="btn btn-primary" onClick={openScheduleModal}>
            <Plus size={16} /> Schedule Follow-Up
          </button>
        )}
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
        onCancel={async (followUpId, remarks) => {
          await updateFollowUp(followUpId, { status: 'Cancelled', completionRemarks: remarks });
          await fetchFollowUps();
        }}
      />

      <Modal
        isOpen={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        title="Schedule Follow-Up"
        size="sm"
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setScheduleOpen(false)}
              disabled={scheduleSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="schedule-followup-form"
              className="btn btn-primary"
              disabled={scheduleSubmitting}
            >
              {scheduleSubmitting ? 'Saving...' : 'Schedule Follow-Up'}
            </button>
          </>
        }
      >
        <form id="schedule-followup-form" className="followup-complete-form" onSubmit={handleScheduleSubmit}>
          {scheduleError && <div className="alert-error">{scheduleError}</div>}
          <div className="form-field">
            <label className="form-label" htmlFor="schedule-lead-select">
              Lead *
            </label>
            <GlassSelect
              value={scheduleForm.leadId}
              onChange={(val) => setScheduleForm((prev) => ({ ...prev, leadId: val }))}
              placeholder="Select a lead..."
              options={leads.map((l) => ({
                value: l._id,
                label: l.companyName ? `${l.leadName} (${l.companyName})` : l.leadName,
              }))}
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="schedule-date-input">
              Scheduled Date *
            </label>
            <input
              id="schedule-date-input"
              type="date"
              className="form-input"
              value={scheduleForm.scheduledDate}
              onChange={(e) => setScheduleForm((prev) => ({ ...prev, scheduledDate: e.target.value }))}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="schedule-next-req">
              Next Requirement
            </label>
            <input
              id="schedule-next-req"
              type="text"
              className="form-input"
              value={scheduleForm.nextRequirement}
              onChange={(e) =>
                setScheduleForm((prev) => ({ ...prev, nextRequirement: e.target.value }))
              }
              placeholder="e.g. Send revised quotation"
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="schedule-remarks">
              Remarks
            </label>
            <textarea
              id="schedule-remarks"
              className="form-textarea"
              rows={2}
              value={scheduleForm.remarks}
              onChange={(e) => setScheduleForm((prev) => ({ ...prev, remarks: e.target.value }))}
              placeholder="Notes for this follow-up..."
            />
          </div>
        </form>
      </Modal>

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
