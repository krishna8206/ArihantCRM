import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Clock,
  ExternalLink,
  FileText,
  Package,
  PackagePlus,
  Plus,
  ShoppingCart,
} from 'lucide-react';
import { Loader } from '../../components/common/Loader';
import { EmptyState } from '../../components/common/EmptyState';
import { StatusDot, StatusDotLegend } from '../../components/common/StatusDot';
import { GlassSelect } from '../../components/common/GlassSelect';
import { PurchaseBoard } from '../orders/PurchaseBoard';
import { OrderFormModal } from '../orders/OrderFormModal';
import { LeadFormModal } from '../leads/LeadFormModal';
import { VendorDetailModal } from '../orders/VendorDetailModal';
import { QuickCreateModal } from './QuickCreateModal';
import { useAuth } from '../../hooks/useAuth';
import { useConfig } from '../../hooks/useConfig';
import { MODULES, PERMISSIONS } from '../../config/constants';
import { createOrder, listOrders, updateOrderStatus } from '../../services/orderService';
import { createLead, listLeads, transitionLeadStage } from '../../services/leadService';
import { listVendors } from '../../services/vendorService';
import './WorkspaceCommandCenter.css';

const QUOTATION_WIP_MATCH = ['quotation preparation', 'quotation sent', 'quotation wip', 'negotiation'];
const QUOTATION_PENDING_MATCH = ['enquiry received', 'quotation pending', 'initial discussion', 'requirement'];

function matchesAnyStage(stage, needles) {
  const s = String(stage || '').toLowerCase();
  return needles.some((n) => s.includes(n));
}

export function WorkspaceCommandCenter({ onDataChanged = null }) {
  const navigate = useNavigate();
  const { can } = useAuth();
  const { config } = useConfig();

  const canViewOrders = can(MODULES.ORDERS, PERMISSIONS.VIEW);
  const canAddOrder = can(MODULES.ORDERS, PERMISSIONS.ADD);
  const canEditOrder = can(MODULES.ORDERS, PERMISSIONS.EDIT);
  const canViewVendors = can(MODULES.VENDORS, PERMISSIONS.VIEW);
  const canViewLeads = can(MODULES.LEADS, PERMISSIONS.VIEW);
  const canAddLead = can(MODULES.LEADS, PERMISSIONS.ADD);
  const canEditLead = can(MODULES.LEADS, PERMISSIONS.EDIT);

  const [activeTab, setActiveTab] = useState('orders'); // orders | purchase | wip | pending
  const [orders, setOrders] = useState([]);
  const [leads, setLeads] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  const [quickOpen, setQuickOpen] = useState(false);
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [orderPrefill, setOrderPrefill] = useState(null);
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [leadInitial, setLeadInitial] = useState(null);
  const [detailVendorId, setDetailVendorId] = useState(null);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [oRes, lRes, vRes] = await Promise.all([
        canViewOrders ? listOrders({ limit: 100 }) : Promise.resolve({ data: [] }),
        canViewLeads ? listLeads({ limit: 100 }) : Promise.resolve({ data: [] }),
        canViewOrders || canViewVendors
          ? listVendors({ limit: 200 }).catch(() => ({ data: [] }))
          : Promise.resolve({ data: [] }),
      ]);
      setOrders(oRes.data || []);
      setLeads(lRes.data || []);
      setVendors(vRes.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load workspace data.');
    } finally {
      setLoading(false);
    }
  }, [canViewOrders, canViewLeads, canViewVendors]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const activeOrders = useMemo(
    () => orders.filter((o) => !['Delivered', 'Cancelled'].includes(o.currentStatus)),
    [orders]
  );

  const orderPartyGroups = useMemo(() => {
    const map = new Map();
    for (const order of activeOrders) {
      const key = String(order.customerName || 'Unnamed Party').trim().toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          key,
          customerName: order.customerName || 'Unnamed Party',
          companyDetails: order.companyDetails || '',
          contactInformation: order.contactInformation || {},
          items: [],
        });
      }
      map.get(key).items.push(order);
    }
    return Array.from(map.values());
  }, [activeOrders]);

  const purchaseAssignedCount = useMemo(
    () => activeOrders.filter((o) => Boolean(o.assignedVendor)).length,
    [activeOrders]
  );

  const wipLeads = useMemo(
    () =>
      leads.filter(
        (l) => !l.isProspect && matchesAnyStage(l.currentStage, QUOTATION_WIP_MATCH)
      ),
    [leads]
  );

  const pendingLeads = useMemo(
    () =>
      leads.filter(
        (l) => !l.isProspect && matchesAnyStage(l.currentStage, QUOTATION_PENDING_MATCH)
      ),
    [leads]
  );

  const stages = config.leadStages || [];
  const defaultWipStage =
    stages.find((s) => s.toLowerCase().includes('quotation sent')) ||
    stages.find((s) => s.toLowerCase().includes('quotation')) ||
    stages[0];
  const defaultPendingStage =
    stages.find((s) => s.toLowerCase().includes('enquiry')) || stages[0];

  async function refreshAll() {
    await loadWorkspace();
    setRefreshKey((k) => k + 1);
    if (onDataChanged) await onDataChanged();
  }

  function handleQuickSelect(kind) {
    if (kind === 'order') {
      setOrderPrefill(null);
      setOrderModalOpen(true);
    } else if (kind === 'purchase') {
      setOrderPrefill({ currentStatus: 'Vendor Pending' });
      setOrderModalOpen(true);
    } else if (kind === 'quotation_wip') {
      setLeadInitial({ currentStage: defaultWipStage });
      setLeadModalOpen(true);
    } else if (kind === 'quotation_pending') {
      setLeadInitial({ currentStage: defaultPendingStage });
      setLeadModalOpen(true);
    }
  }

  function handleTabAdd() {
    if (activeTab === 'orders') handleQuickSelect('order');
    else if (activeTab === 'purchase') handleQuickSelect('purchase');
    else if (activeTab === 'wip') handleQuickSelect('quotation_wip');
    else handleQuickSelect('quotation_pending');
  }

  async function handleOrderStatusChange(orderId, nextStatus) {
    try {
      await updateOrderStatus(orderId, { status: nextStatus });
      await refreshAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update order status.');
    }
  }

  async function handleLeadStageChange(leadId, nextStage) {
    try {
      await transitionLeadStage(leadId, {
        stage: nextStage,
        remarks: 'Moved from Dashboard Workspace',
      });
      await refreshAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update lead stage.');
    }
  }

  function renderLeadBoard(list, emptyLabel) {
    if (loading) {
      return (
        <div className="card">
          <Loader />
        </div>
      );
    }
    if (!list.length) {
      return (
        <div className="card">
          <EmptyState
            title={`No items in ${emptyLabel}`}
            description="Click + Add to capture a new record directly from this screen."
          />
        </div>
      );
    }
    return (
      <div className="ws-cards-grid">
        {list.map((lead) => {
          const displayCompany = lead.companyName || lead.leadName;
          const displayProduct = lead.productName || lead.requirementDetails || 'No product specified';
          return (
            <div key={lead._id} className="ws-item-card">
              <div className="ws-item-head">
                <div className="ws-item-company">
                  <StatusDot status={lead.currentStage} size="md" />
                  <strong>{displayCompany}</strong>
                </div>
                {lead.quantity && <span className="ws-item-qty">{lead.quantity}</span>}
              </div>
              <p className="ws-item-product">{displayProduct}</p>
              <div className="ws-item-footer">
                {canEditLead && stages.length > 0 && (
                  <div className="ws-item-select">
                    <GlassSelect
                      value={lead.currentStage}
                      onChange={(val) => handleLeadStageChange(lead._id, val)}
                      options={stages}
                    />
                  </div>
                )}
                <div className="ws-item-actions">
                  <button
                    type="button"
                    className="ws-icon-btn"
                    title="Open Lead"
                    onClick={() => navigate(`/leads/${lead._id}`)}
                  >
                    <ExternalLink size={13} />
                  </button>
                  {canAddOrder && (
                    <button
                      type="button"
                      className="ws-icon-btn"
                      title="Convert to Order"
                      onClick={() => {
                        setOrderPrefill({
                          customerName: lead.companyName || lead.leadName,
                          companyDetails: lead.companyName || '',
                          mobileNumber: lead.mobileNumber || '',
                          email: lead.email || '',
                          address: lead.businessAddress || '',
                          productOrServiceDetails: lead.productName || lead.requirementDetails || '',
                          linkedLead: lead._id,
                        });
                        setOrderModalOpen(true);
                      }}
                    >
                      <PackagePlus size={13} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  const tabs = [
    canViewOrders && { key: 'orders', label: 'Orders', icon: Package, count: activeOrders.length },
    canViewVendors && {
      key: 'purchase',
      label: 'Purchase (Vendors)',
      icon: ShoppingCart,
      count: purchaseAssignedCount,
    },
    canViewLeads && { key: 'wip', label: 'Quotation WIP', icon: FileText, count: wipLeads.length },
    canViewLeads && {
      key: 'pending',
      label: 'Quotation Pending',
      icon: Clock,
      count: pendingLeads.length,
    },
  ].filter(Boolean);

  return (
    <div className="ws-wrap">
      {error && <div className="alert-error dash-error">{error}</div>}

      <div className="ws-toolbar">
        <div className="ws-tabs" role="tablist" aria-label="Workspace priority tabs">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                className={`ws-tab-btn ${active ? 'is-active' : ''}`}
                onClick={() => setActiveTab(tab.key)}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
                <span className="ws-tab-count">{tab.count}</span>
              </button>
            );
          })}
        </div>

        <div className="ws-actions">
          {(canAddOrder || canAddLead) && (
            <>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleTabAdd}>
                <Plus size={14} /> Add Here
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setQuickOpen(true)}
              >
                <Plus size={14} /> Quick New
              </button>
            </>
          )}
        </div>
      </div>

      {activeTab !== 'purchase' && (
        <div className="ws-legend-row">
          <StatusDotLegend />
        </div>
      )}

      {activeTab === 'orders' &&
        (loading ? (
          <div className="card">
            <Loader />
          </div>
        ) : orderPartyGroups.length === 0 ? (
          <div className="card">
            <EmptyState
              title="No active orders"
              description="Click + Add Here or Quick New to add an order directly."
            />
          </div>
        ) : (
          <div className="ws-cards-grid">
            {orderPartyGroups.map((group) => (
              <div key={group.key} className="ws-item-card">
                <div className="ws-item-head">
                  <div className="ws-item-company">
                    <strong>{group.customerName}</strong>
                    <span className="ws-item-qty">{group.items.length}</span>
                  </div>
                  {canAddOrder && (
                    <button
                      type="button"
                      className="ws-add-party-btn"
                      title={`Add order for ${group.customerName}`}
                      onClick={() => {
                        setOrderPrefill({
                          customerName: group.customerName,
                          companyDetails: group.companyDetails,
                          mobileNumber: group.contactInformation?.mobileNumber || '',
                          email: group.contactInformation?.email || '',
                          address: group.contactInformation?.address || '',
                        });
                        setOrderModalOpen(true);
                      }}
                    >
                      <Plus size={13} />
                    </button>
                  )}
                </div>

                <div className="ws-order-items">
                  {group.items.map((item) => (
                    <div key={item._id} className="ws-order-row">
                      <StatusDot
                        status={item.currentStatus}
                        size="sm"
                        options={canEditOrder ? config.orderStatuses : []}
                        onChange={
                          canEditOrder ? (next) => handleOrderStatusChange(item._id, next) : null
                        }
                      />
                      <button
                        type="button"
                        className="ws-order-name"
                        onClick={() => navigate(`/orders/${item._id}`)}
                      >
                        {item.productOrServiceDetails || item.orderNumber}
                      </button>
                      <span className="ws-item-qty">
                        {item.quantity ?? 0}
                        {item.stockQuantity > 0 ? ` (+${item.stockQuantity})` : ''}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ))}

      {activeTab === 'purchase' && (
        <PurchaseBoard key={refreshKey} onOpenVendor={(id) => setDetailVendorId(id)} />
      )}

      {activeTab === 'wip' && renderLeadBoard(wipLeads, 'Quotation WIP')}
      {activeTab === 'pending' && renderLeadBoard(pendingLeads, 'Quotation Pending')}

      <QuickCreateModal
        isOpen={quickOpen}
        onClose={() => setQuickOpen(false)}
        onSelect={handleQuickSelect}
        canOrder={canAddOrder}
        canLead={canAddLead}
      />

      <OrderFormModal
        isOpen={orderModalOpen}
        onClose={() => {
          setOrderModalOpen(false);
          setOrderPrefill(null);
        }}
        onSubmit={async (payload) => {
          await createOrder(payload);
          await refreshAll();
        }}
        prefillData={orderPrefill}
        vendors={vendors}
        statuses={config.orderStatuses}
      />

      <LeadFormModal
        isOpen={leadModalOpen}
        onClose={() => {
          setLeadModalOpen(false);
          setLeadInitial(null);
        }}
        onSubmit={async (payload) => {
          await createLead({
            ...payload,
            currentStage: leadInitial?.currentStage || payload.currentStage,
          });
          await refreshAll();
        }}
        categories={config.leadCategories}
        stages={config.leadStages}
      />

      <VendorDetailModal
        isOpen={Boolean(detailVendorId)}
        onClose={() => setDetailVendorId(null)}
        vendorId={detailVendorId}
      />
    </div>
  );
}
