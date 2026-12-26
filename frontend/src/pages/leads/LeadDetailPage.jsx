import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarPlus, Clock, Edit2, GitCommit, PackagePlus } from 'lucide-react';
import { Loader } from '../../components/common/Loader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { KpiCard } from '../../components/common/KpiCard';
import { GlassSelect } from '../../components/common/GlassSelect';
import { Modal } from '../../components/common/Modal';
import { LeadFormModal } from './LeadFormModal';
import { FollowUpDetailModal } from './FollowUpDetailModal';
import { OrderFormModal } from '../orders/OrderFormModal';
import { CommunicationTimeline } from '../../components/communication/CommunicationTimeline';
import { useAuth } from '../../hooks/useAuth';
import { useConfig } from '../../hooks/useConfig';
import { MODULES, PERMISSIONS } from '../../config/constants';
import { getLeadById, transitionLeadStage, updateLead } from '../../services/leadService';
import { createFollowUp, updateFollowUp } from '../../services/followUpService';
import { createOrder } from '../../services/orderService';
import { listVendors } from '../../services/vendorService';
import { formatDate, formatDateTime, formatDurationMinutes } from '../../utils/formatters';
import './LeadDetailPage.css';

export function LeadDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { can } = useAuth();
  const { config } = useConfig();
  const categories = config.leadCategories;
  const stages = config.leadStages;
  const canEdit = can(MODULES.LEADS, PERMISSIONS.EDIT);
  const canAdd = can(MODULES.LEADS, PERMISSIONS.ADD);
  const canCreateOrder = can(MODULES.ORDERS, PERMISSIONS.ADD);

  const [detail, setDetail] = useState(null);
  const [vendors, setVendors] = useState([]);
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [nextStage, setNextStage] = useState('');
  const [stageRemarks, setStageRemarks] = useState('');
  const [updatingStage, setUpdatingStage] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [followUpOpen, setFollowUpOpen] = useState(false);
  const [followUpDate, setFollowUpDate] = useState('');
  const [followUpReq, setFollowUpReq] = useState('');
  const [followUpRemarks, setFollowUpRemarks] = useState('');
  const [selectedFollowUp, setSelectedFollowUp] = useState(null);

  const fetchDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [data, vendorsRes] = await Promise.all([
        getLeadById(id),
        canCreateOrder ? listVendors({ limit: 200 }).catch(() => ({ data: [] })) : Promise.resolve({ data: [] }),
      ]);
      setDetail(data);
      setNextStage(data.lead.currentStage);
      setVendors(vendorsRes.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load lead details.');
    } finally {
      setLoading(false);
    }
  }, [id, canCreateOrder]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  async function handleStageUpdate(e) {
    e.preventDefault();
    if (!nextStage) return;
    setUpdatingStage(true);
    try {
      await transitionLeadStage(id, { stage: nextStage, remarks: stageRemarks });
      setStageRemarks('');
      await fetchDetail();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to transition stage.');
    } finally {
      setUpdatingStage(false);
    }
  }

  async function handleScheduleFollowUp(e) {
    e.preventDefault();
    await createFollowUp({
      leadId: id,
      scheduledDate: followUpDate,
      nextRequirement: followUpReq,
      remarks: followUpRemarks,
    });
    setFollowUpOpen(false);
    setFollowUpDate('');
    setFollowUpReq('');
    setFollowUpRemarks('');
    await fetchDetail();
  }

  if (loading) {
    return (
      <div className="card">
        <Loader />
      </div>
    );
  }

  if (!detail?.lead) {
    return <div className="alert-error">{error || 'Lead not found.'}</div>;
  }

  const { lead, timeInCurrentStageMinutes, totalAgeMinutes, history, followUps } = detail;

  return (
    <div>
      <div className="page-header">
        <div className="lead-detail-title-row">
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => navigate('/leads')}>
            <ArrowLeft size={14} /> Back
          </button>
          <div>
            <h1 className="page-title">{lead.leadName}</h1>
            <p className="page-subtitle">
              {lead.companyName || 'Individual'} • {lead.mobileNumber}
              {lead.email ? ` • ${lead.email}` : ''}
            </p>
          </div>
        </div>

        <div className="lead-detail-actions">
          {canCreateOrder && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setOrderModalOpen(true)}
            >
              <PackagePlus size={15} /> Convert to Order
            </button>
          )}
          {canAdd && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setFollowUpOpen(true)}
            >
              <CalendarPlus size={15} /> Schedule Follow-Up
            </button>
          )}
          {canEdit && (
            <button type="button" className="btn btn-primary" onClick={() => setEditOpen(true)}>
              <Edit2 size={15} /> Edit Lead
            </button>
          )}
        </div>
      </div>

      {error && <div className="alert-error lead-detail-error">{error}</div>}

      <div className="lead-kpi-grid">
        <KpiCard
          title="Current Stage"
          value={lead.currentStage}
          subtitle={`Category: ${lead.category}`}
          icon={GitCommit}
          tone="primary"
        />
        <KpiCard
          title="Time in Current Stage"
          value={formatDurationMinutes(timeInCurrentStageMinutes)}
          subtitle={`Entered ${formatDate(lead.stageEnteredAt)}`}
          icon={Clock}
          tone="warning"
        />
        <KpiCard
          title="First Response Time"
          value={
            lead.responseTimeMinutes !== null && lead.responseTimeMinutes !== undefined
              ? formatDurationMinutes(lead.responseTimeMinutes)
              : 'Pending'
          }
          subtitle={`Total Lead Age: ${formatDurationMinutes(totalAgeMinutes)}`}
          icon={Clock}
          tone="success"
        />
        <KpiCard
          title="Quotation / Conversion"
          value={
            lead.conversionTimeMinutes !== null && lead.conversionTimeMinutes !== undefined
              ? formatDurationMinutes(lead.conversionTimeMinutes)
              : lead.quotationTurnaroundMinutes !== null &&
                  lead.quotationTurnaroundMinutes !== undefined
                ? `Quote: ${formatDurationMinutes(lead.quotationTurnaroundMinutes)}`
                : 'In Progress'
          }
          subtitle={`Next Follow-Up: ${formatDate(lead.followUpDate)}`}
          icon={Clock}
          tone="primary"
        />
      </div>

      {canEdit && (
        <form className="card lead-stage-bar" onSubmit={handleStageUpdate}>
          <div className="lead-stage-field">
            <label className="form-label">Move Pipeline Stage</label>
            <GlassSelect value={nextStage} onChange={setNextStage} options={stages} />
          </div>
          <div className="lead-stage-remarks">
            <label className="form-label">Stage Transition Remarks</label>
            <input
              type="text"
              className="form-input"
              value={stageRemarks}
              onChange={(e) => setStageRemarks(e.target.value)}
              placeholder="Optional notes for stage update..."
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={updatingStage}>
            {updatingStage ? 'Updating...' : 'Update Stage'}
          </button>
        </form>
      )}

      <div className="lead-detail-grid">
        <div className="card">
          <h3 className="lead-section-heading">Lead Information</h3>
          <dl className="lead-info-list">
            <div>
              <dt>Contact Person</dt>
              <dd>{lead.contactPerson || '-'}</dd>
            </div>
            <div>
              <dt>Lead Source</dt>
              <dd>{lead.leadSource || '-'}</dd>
            </div>
            <div>
              <dt>Business Address</dt>
              <dd>{lead.businessAddress || '-'}</dd>
            </div>
            <div>
              <dt>Requirement Details</dt>
              <dd>{lead.requirementDetails || '-'}</dd>
            </div>
            <div>
              <dt>Enquiry Description</dt>
              <dd>{lead.enquiryDescription || '-'}</dd>
            </div>
            <div>
              <dt>Internal Remarks</dt>
              <dd>{lead.internalRemarks || '-'}</dd>
            </div>
          </dl>
          {Array.isArray(lead.items) && lead.items.length > 0 && (
            <div className="lead-detail-items-section">
              <h4 className="lead-detail-items-heading">
                Inquired Items ({lead.items.length})
              </h4>
              <div className="lead-detail-items-wrap">
                <table className="lead-detail-items-table">
                  <thead>
                    <tr>
                      <th>Item Name</th>
                      <th>Qty / Size</th>
                      <th className="lead-detail-rate-col">Rate (INR)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lead.items.map((item, idx) => (
                      <tr key={idx}>
                        <td>{item.itemName || '-'}</td>
                        <td>{item.quantityOrSize || '-'}</td>
                        <td className="lead-detail-rate-col">
                          {item.rate ? `₹${Number(item.rate).toLocaleString('en-IN')}` : '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="card">
          <h3 className="lead-section-heading">Follow-Ups ({followUps.length})</h3>
          {followUps.length === 0 ? (
            <p className="page-subtitle">No follow-ups scheduled yet.</p>
          ) : (
            <div className="lead-timeline">
              {followUps.map((f) => (
                <button
                  key={f._id}
                  type="button"
                  className="lead-timeline-item lead-timeline-clickable"
                  onClick={() => setSelectedFollowUp(f)}
                >
                  <div className="lead-timeline-top">
                    <strong>{formatDate(f.scheduledDate)}</strong>
                    <StatusBadge label={f.status} />
                  </div>
                  <p>{f.nextRequirement || 'Scheduled follow-up'}</p>
                  {f.completionRemarks && (
                    <span>Outcome: {f.completionRemarks}</span>
                  )}
                  {!f.completionRemarks && f.remarks && <span>{f.remarks}</span>}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card lead-history-card">
        <h3 className="lead-section-heading">Stage &amp; Activity History ({history.length})</h3>
        <div className="lead-timeline">
          {history.map((h) => (
            <div key={h._id} className="lead-timeline-item">
              <div className="lead-timeline-top">
                <strong>{h.activityType}</strong>
                <span>{formatDateTime(h.createdAt)}</span>
              </div>
              <p>{h.remarks}</p>
              {h.durationInPreviousStageMinutes > 0 && (
                <span>
                  Previous stage duration: {formatDurationMinutes(h.durationInPreviousStageMinutes)}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      <CommunicationTimeline
        entityType="Lead"
        entityId={lead._id}
        defaultPhone={lead.mobileNumber}
        defaultEmail={lead.email}
      />

      <LeadFormModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        onSubmit={async (payload) => {
          await updateLead(id, payload);
          await fetchDetail();
        }}
        initialLead={lead}
        categories={categories}
        stages={stages}
      />

      <Modal
        isOpen={followUpOpen}
        onClose={() => setFollowUpOpen(false)}
        title="Schedule Lead Follow-Up"
        size="sm"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setFollowUpOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="detail-followup-form" className="btn btn-primary">
              Save Follow-Up
            </button>
          </>
        }
      >
        <form id="detail-followup-form" className="lead-followup-form" onSubmit={handleScheduleFollowUp}>
          <div className="form-field">
            <label className="form-label">Scheduled Date *</label>
            <input
              type="date"
              className="form-input"
              value={followUpDate}
              onChange={(e) => setFollowUpDate(e.target.value)}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Next Follow-Up Requirement</label>
            <input
              type="text"
              className="form-input"
              value={followUpReq}
              onChange={(e) => setFollowUpReq(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label className="form-label">Remarks</label>
            <textarea
              className="form-textarea"
              rows={2}
              value={followUpRemarks}
              onChange={(e) => setFollowUpRemarks(e.target.value)}
            />
          </div>
        </form>
      </Modal>

      <FollowUpDetailModal
        isOpen={Boolean(selectedFollowUp)}
        onClose={() => setSelectedFollowUp(null)}
        followUp={selectedFollowUp}
        leadFallback={lead}
        canEdit={canEdit}
        onMarkComplete={async (followUpId, remarks) => {
          await updateFollowUp(followUpId, { status: 'Completed', completionRemarks: remarks });
          await fetchDetail();
        }}
        onCancel={async (followUpId, remarks) => {
          await updateFollowUp(followUpId, { status: 'Cancelled', completionRemarks: remarks });
          await fetchDetail();
        }}
      />

      <OrderFormModal
        isOpen={orderModalOpen}
        onClose={() => setOrderModalOpen(false)}
        vendors={vendors}
        prefillData={{
          customerName: lead.companyName || lead.leadName,
          companyDetails: lead.companyName,
          mobileNumber: lead.mobileNumber,
          email: lead.email,
          address: lead.businessAddress,
          productOrServiceDetails: lead.requirementDetails || lead.leadName,
          orderDescription: lead.enquiryDescription,
          internalRemarks: lead.internalRemarks,
        }}
        onSubmit={async (payload) => {
          const created = await createOrder({ ...payload, linkedLead: lead._id });
          navigate(`/orders/${created._id}`);
        }}
      />
    </div>
  );
}
