import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, CheckCircle2, ExternalLink, User } from 'lucide-react';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/StatusBadge';
import { formatDate, formatDateTime } from '../../utils/formatters';
import './FollowUpDetailModal.css';

export function FollowUpDetailModal({
  isOpen,
  onClose,
  followUp,
  leadFallback = null,
  canEdit = false,
  onMarkComplete = null,
}) {
  const navigate = useNavigate();
  const [completionRemarks, setCompletionRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!followUp) return null;

  const leadInfo = followUp.lead || leadFallback;
  const isOverdue =
    followUp.status === 'Pending' && new Date(followUp.scheduledDate) < new Date();

  async function handleCompleteSubmit(e) {
    e.preventDefault();
    if (!onMarkComplete) return;
    setSubmitting(true);
    try {
      await onMarkComplete(followUp._id, completionRemarks);
      setCompletionRemarks('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Follow-Up Details"
      size="md"
      footer={
        <>
          {leadInfo?._id && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                onClose();
                navigate(`/leads/${leadInfo._id}`);
              }}
            >
              <ExternalLink size={14} /> Open Lead
            </button>
          )}
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Close
          </button>
        </>
      }
    >
      <div className="followup-detail-body">
        <div className="followup-detail-top">
          <div className="followup-detail-badges">
            <StatusBadge label={followUp.status} />
            {isOverdue && <StatusBadge label="Overdue" variant="badge-hot" />}
          </div>
          <span className="followup-detail-date">
            <Calendar size={14} /> Scheduled: {formatDate(followUp.scheduledDate)}
          </span>
        </div>

        {leadInfo && (
          <div className="followup-detail-lead-box">
            <div>
              <strong>{leadInfo.leadName}</strong>
              <span>
                {leadInfo.companyName || 'Individual'}
                {leadInfo.mobileNumber ? ` • ${leadInfo.mobileNumber}` : ''}
              </span>
            </div>
            {leadInfo.currentStage && (
              <StatusBadge label={leadInfo.currentStage} variant="badge-new" />
            )}
          </div>
        )}

        <dl className="followup-detail-grid">
          <div>
            <dt>Next Requirement</dt>
            <dd>{followUp.nextRequirement || '-'}</dd>
          </div>
          <div>
            <dt>Assigned To</dt>
            <dd className="followup-detail-user">
              <User size={13} />
              <span>{followUp.assignedTo?.name || followUp.assignedTo?.email || 'Unassigned'}</span>
            </dd>
          </div>
          <div>
            <dt>Initial Remarks</dt>
            <dd>{followUp.remarks || '-'}</dd>
          </div>
          <div>
            <dt>Created At</dt>
            <dd>{formatDateTime(followUp.createdAt)}</dd>
          </div>
          {followUp.status === 'Completed' && (
            <>
              <div>
                <dt>Completed At</dt>
                <dd>{formatDateTime(followUp.completedAt)}</dd>
              </div>
              <div>
                <dt>Completion Remarks</dt>
                <dd>{followUp.completionRemarks || '-'}</dd>
              </div>
            </>
          )}
        </dl>

        {canEdit && followUp.status === 'Pending' && onMarkComplete && (
          <form className="followup-detail-complete-box" onSubmit={handleCompleteSubmit}>
            <label className="form-label">Mark as Completed (Optional Remarks)</label>
            <textarea
              className="form-textarea"
              rows={2}
              value={completionRemarks}
              onChange={(e) => setCompletionRemarks(e.target.value)}
              placeholder="Summary of discussion or outcome..."
            />
            <button type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
              <CheckCircle2 size={14} /> {submitting ? 'Saving...' : 'Mark Completed'}
            </button>
          </form>
        )}
      </div>
    </Modal>
  );
}
