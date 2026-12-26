import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  ExternalLink,
  MessageCircle,
  MessageSquare,
  PackagePlus,
} from 'lucide-react';
import { Loader } from '../../components/common/Loader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { StatusDot, StatusDotLegend } from '../../components/common/StatusDot';
import { GlassSelect } from '../../components/common/GlassSelect';
import { DataTable } from '../../components/common/DataTable';
import { EmptyState } from '../../components/common/EmptyState';
import { WhatsAppModal } from '../../components/communication/WhatsAppModal';
import { OrderFormModal } from '../orders/OrderFormModal';
import { useAuth } from '../../hooks/useAuth';
import { useConfig } from '../../hooks/useConfig';
import { MODULES, PERMISSIONS } from '../../config/constants';
import { getPipelineSummary, listLeads, transitionLeadStage } from '../../services/leadService';
import { createOrder } from '../../services/orderService';
import { listVendors } from '../../services/vendorService';
import { buildWhatsAppUrl, formatDate } from '../../utils/formatters';
import './LeadPipelinePage.css';

export function LeadPipelinePage() {
  const navigate = useNavigate();
  const { can } = useAuth();
  const { config } = useConfig();

  const canEditLead = can(MODULES.LEADS, PERMISSIONS.EDIT);
  const canSendComm = can(MODULES.COMMUNICATIONS, PERMISSIONS.ADD);
  const canCreateOrder = can(MODULES.ORDERS, PERMISSIONS.ADD);

  const [summary, setSummary] = useState(null);
  const [activeStage, setActiveStage] = useState('');
  const [stageLeads, setStageLeads] = useState([]);
  const [stageLoading, setStageLoading] = useState(false);
  const [movingId, setMovingId] = useState('');
  const [showStalledOnly, setShowStalledOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [waLead, setWaLead] = useState(null);
  const [convertLead, setConvertLead] = useState(null);
  const [vendors, setVendors] = useState([]);

  const loadSummary = useCallback(async (preserveSelection = true) => {
    try {
      const data = await getPipelineSummary();
      setSummary(data);
      const breakdown = data?.stageBreakdown || [];
      setActiveStage((prev) => {
        if (preserveSelection && prev && breakdown.some((s) => s.stage === prev)) {
          return prev;
        }
        const firstWithLeads = breakdown.find((s) => s.count > 0);
        return firstWithLeads ? firstWithLeads.stage : breakdown[0]?.stage || '';
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load pipeline summary.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadStageLeads = useCallback(async (stage) => {
    if (!stage) {
      setStageLeads([]);
      return;
    }
    setStageLoading(true);
    try {
      const res = await listLeads({ stage, limit: 100 });
      setStageLeads(res.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load leads for this stage.');
    } finally {
      setStageLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary(false);
  }, [loadSummary]);

  useEffect(() => {
    if (canCreateOrder) {
      listVendors({ limit: 200 })
        .then((res) => setVendors(res.data || []))
        .catch(() => setVendors([]));
    }
  }, [canCreateOrder]);

  useEffect(() => {
    if (!showStalledOnly && activeStage) {
      loadStageLeads(activeStage);
    }
  }, [activeStage, showStalledOnly, loadStageLeads]);

  async function handleInlineStageChange(leadId, nextStage) {
    if (!nextStage || nextStage === activeStage) return;
    setMovingId(leadId);
    setError('');
    try {
      await transitionLeadStage(leadId, {
        stage: nextStage,
        remarks: `Moved from ${activeStage} via pipeline board`,
      });
      await Promise.all([loadSummary(true), loadStageLeads(activeStage)]);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to move lead stage.');
    } finally {
      setMovingId('');
    }
  }

  async function handleCreateConvertedOrder(payload) {
    const order = await createOrder(payload);
    setConvertLead(null);
    navigate(`/orders/${order._id}`);
  }

  const stageOptions = (summary?.stageBreakdown || []).map((s) => s.stage);

  const stalledColumns = [
    {
      key: 'leadName',
      header: 'Lead',
      render: (row) => (
        <div className="pipeline-lead-cell">
          <strong>{row.companyName || row.leadName}</strong>
          <span>{row.companyName ? row.leadName : '-'}</span>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (row) => <StatusBadge label={row.category} />,
    },
    {
      key: 'currentStage',
      header: 'Stuck At Stage',
      render: (row) => <StatusBadge label={row.currentStage} variant="badge-hot" />,
    },
    {
      key: 'stageEnteredAt',
      header: 'In Stage Since',
      render: (row) => formatDate(row.stageEnteredAt),
    },
    {
      key: 'action',
      header: 'Action',
      render: (row) => (
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => navigate(`/leads/${row._id}`)}
        >
          Open <ArrowRight size={13} />
        </button>
      ),
    },
  ];

  const activeStageMeta = (summary?.stageBreakdown || []).find((s) => s.stage === activeStage);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Lead Stage &amp; Process Pipeline</h1>
          <p className="page-subtitle">
            Click any stage tab to view its leads below and move stages directly without leaving this screen.
          </p>
        </div>
      </div>

      {error && <div className="alert-error">{error}</div>}

      {loading ? (
        <div className="card">
          <Loader />
        </div>
      ) : (
        <>
          <div className="pipeline-grid" role="tablist" aria-label="Pipeline stages">
            {(summary?.stageBreakdown || []).map((item, idx) => {
              const isActive = !showStalledOnly && item.stage === activeStage;
              return (
                <button
                  key={item.stage}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`pipeline-stage-card ${isActive ? 'is-active' : ''}`}
                  onClick={() => {
                    setShowStalledOnly(false);
                    setActiveStage(item.stage);
                  }}
                >
                  <div className="pipeline-stage-top">
                    <span className="pipeline-stage-index">Stage {idx + 1}</span>
                    <strong className="pipeline-stage-count">{item.count}</strong>
                  </div>
                  <div className="pipeline-stage-title-row">
                    <StatusDot status={item.stage} size="sm" />
                    <h3 className="pipeline-stage-title">{item.stage}</h3>
                  </div>
                  <div className="pipeline-stage-meta">
                    <Clock size={13} />
                    <span>Avg pending: {item.avgPendingHours} hrs</span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="pipeline-board-bar">
            <div className="pipeline-board-title">
              {showStalledOnly ? (
                <>
                  <AlertTriangle size={17} className="pipeline-stalled-icon" />
                  <h3>Stalled Leads ({summary?.stalledCount || 0})</h3>
                  <span className="pipeline-board-sub">
                    Over {summary?.stalledThresholdHours || 72} hours in current stage
                  </span>
                </>
              ) : (
                <>
                  <StatusDot status={activeStage} size="md" />
                  <h3>
                    {activeStage} ({activeStageMeta?.count ?? stageLeads.length})
                  </h3>
                </>
              )}
            </div>

            <div className="pipeline-board-controls">
              <StatusDotLegend />
              <button
                type="button"
                className={`btn btn-sm ${showStalledOnly ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setShowStalledOnly((prev) => !prev)}
              >
                <AlertTriangle size={13} />
                {showStalledOnly
                  ? 'Back to Stage Board'
                  : `Stalled (${summary?.stalledCount || 0})`}
              </button>
            </div>
          </div>

          {showStalledOnly ? (
            <DataTable
              columns={stalledColumns}
              rows={summary?.stalledLeads || []}
              emptyTitle="No stalled leads"
              emptyDescription="All active leads are progressing within threshold."
              onRowClick={(row) => navigate(`/leads/${row._id}`)}
            />
          ) : stageLoading ? (
            <div className="card">
              <Loader />
            </div>
          ) : stageLeads.length === 0 ? (
            <div className="card">
              <EmptyState
                title={`No leads in ${activeStage || 'this stage'}`}
                description="Select another stage tab above or move a lead into this stage."
              />
            </div>
          ) : (
            <div className="pipeline-cards-grid">
              {stageLeads.map((lead) => {
                const displayCompany = lead.companyName || lead.leadName;
                const displayProduct = lead.productName || lead.requirementDetails || 'No product specified';
                return (
                  <div key={lead._id} className="pipeline-item-card">
                    <div className="pipeline-item-head">
                      <div className="pipeline-item-company">
                        <StatusDot status={lead.currentStage} size="md" />
                        <strong title={displayCompany}>{displayCompany}</strong>
                      </div>
                      {lead.quantity && <span className="pipeline-item-qty">{lead.quantity}</span>}
                    </div>

                    <p className="pipeline-item-product" title={displayProduct}>
                      {displayProduct}
                    </p>

                    <div className="pipeline-item-footer">
                      {canEditLead && stageOptions.length > 0 ? (
                        <div className="pipeline-item-stage-select">
                          <GlassSelect
                            value={lead.currentStage}
                            onChange={(val) => handleInlineStageChange(lead._id, val)}
                            options={stageOptions}
                            disabled={movingId === lead._id}
                          />
                        </div>
                      ) : (
                        <span className="pipeline-item-date">{formatDate(lead.stageEnteredAt)}</span>
                      )}

                      <div className="pipeline-item-actions">
                        <button
                          type="button"
                          className="pipeline-icon-btn"
                          title="Open Lead Details"
                          aria-label="Open Lead Details"
                          onClick={() => navigate(`/leads/${lead._id}`)}
                        >
                          <ExternalLink size={14} />
                        </button>
                        {buildWhatsAppUrl(lead.mobileNumber) && (
                          <a
                            href={buildWhatsAppUrl(lead.mobileNumber)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="pipeline-wa-btn"
                            title={`Chat on WhatsApp (${lead.mobileNumber})`}
                            aria-label={`Chat on WhatsApp with ${displayCompany}`}
                          >
                            <MessageCircle size={14} />
                          </a>
                        )}
                        {canSendComm && lead.mobileNumber && (
                          <button
                            type="button"
                            className="pipeline-icon-btn"
                            title="Send WhatsApp"
                            aria-label="Send WhatsApp"
                            onClick={() => setWaLead(lead)}
                          >
                            <MessageSquare size={14} />
                          </button>
                        )}
                        {canCreateOrder && (
                          <button
                            type="button"
                            className="pipeline-icon-btn"
                            title="Convert to Order"
                            aria-label="Convert to Order"
                            onClick={() => setConvertLead(lead)}
                          >
                            <PackagePlus size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      <WhatsAppModal
        isOpen={Boolean(waLead)}
        onClose={() => setWaLead(null)}
        entityType="Lead"
        entityId={waLead?._id}
        defaultPhone={waLead?.mobileNumber || ''}
      />

      <OrderFormModal
        isOpen={Boolean(convertLead)}
        onClose={() => setConvertLead(null)}
        onSubmit={handleCreateConvertedOrder}
        vendors={vendors}
        statuses={config.orderStatuses}
        prefillData={
          convertLead
            ? {
                customerName: convertLead.companyName || convertLead.leadName,
                companyDetails: convertLead.companyName || '',
                mobileNumber: convertLead.mobileNumber || '',
                email: convertLead.email || '',
                address: convertLead.businessAddress || '',
                productOrServiceDetails:
                  convertLead.productName || convertLead.requirementDetails || '',
                orderDescription: convertLead.enquiryDescription || '',
                internalRemarks: convertLead.internalRemarks || '',
                linkedLead: convertLead._id,
              }
            : null
        }
      />
    </div>
  );
}
