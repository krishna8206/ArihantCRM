import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Upload, Download, Eye, Edit2, Trash2, Layers, MessageSquare, Mail } from 'lucide-react';
import { DataTable } from '../../components/common/DataTable';
import { FilterBar } from '../../components/common/FilterBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { GlassSelect } from '../../components/common/GlassSelect';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { BulkImportModal } from '../../components/bulk/BulkImportModal';
import { WhatsAppModal } from '../../components/communication/WhatsAppModal';
import { EmailModal } from '../../components/communication/EmailModal';
import { LeadFormModal } from './LeadFormModal';
import { useAuth } from '../../hooks/useAuth';
import { useConfig } from '../../hooks/useConfig';
import { useDebounce } from '../../hooks/useDebounce';
import { usePagination } from '../../hooks/usePagination';
import { MODULES, PERMISSIONS } from '../../config/constants';
import {
  bulkAssignCategory,
  bulkImportLeads,
  createLead,
  deleteLead,
  exportLeadsExcel,
  listLeads,
  updateLead,
} from '../../services/leadService';
import { formatDate } from '../../utils/formatters';
import { triggerBlobDownload } from '../../utils/downloadHelper';
import './LeadsListPage.css';

export function LeadsListPage() {
  const navigate = useNavigate();
  const { can } = useAuth();
  const { config } = useConfig();
  const categories = config.leadCategories;
  const stages = config.leadStages;
  const leadSources = config.leadSources || [];
  const canAdd = can(MODULES.LEADS, PERMISSIONS.ADD);
  const canEdit = can(MODULES.LEADS, PERMISSIONS.EDIT);
  const canDelete = can(MODULES.LEADS, PERMISSIONS.DELETE);
  const canExport = can(MODULES.LEADS, PERMISSIONS.EXPORT);
  const canSendComm = can(MODULES.COMMUNICATIONS, PERMISSIONS.ADD);

  const [leads, setLeads] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [stageFilter, setStageFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [selectingBatch, setSelectingBatch] = useState(false);
  const debouncedSearch = useDebounce(search, 300);
  const { page, limit, setPage, setLimit, resetPage } = usePagination(12);

  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkCategory, setBulkCategory] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [importOpen, setImportOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [bulkWaOpen, setBulkWaOpen] = useState(false);
  const [bulkEmailOpen, setBulkEmailOpen] = useState(false);

  const fetchConfigAndLeads = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const leadsRes = await listLeads({
        page,
        limit,
        search: debouncedSearch || undefined,
        category: categoryFilter || undefined,
        stage: stageFilter || undefined,
        leadSource: sourceFilter || undefined,
        isProspect: typeFilter || undefined,
      });
      setLeads(leadsRes.data || []);
      setMeta(leadsRes.meta || null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load leads.');
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, categoryFilter, stageFilter, sourceFilter, typeFilter]);

  useEffect(() => {
    fetchConfigAndLeads();
  }, [fetchConfigAndLeads]);

  function toggleSelect(id) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleSelectNext100() {
    setSelectingBatch(true);
    try {
      const res = await listLeads({
        page: 1,
        limit: 100,
        search: debouncedSearch || undefined,
        category: categoryFilter || undefined,
        stage: stageFilter || undefined,
        leadSource: sourceFilter || undefined,
        isProspect: typeFilter || undefined,
      });
      const ids = (res.data || []).map((l) => l._id);
      setSelectedIds(ids);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to select batch.');
    } finally {
      setSelectingBatch(false);
    }
  }

  async function handleSaveLead(payload) {
    if (editingLead) {
      await updateLead(editingLead._id, payload);
    } else {
      await createLead(payload);
    }
    await fetchConfigAndLeads();
  }

  async function handleBulkCategoryApply() {
    if (!selectedIds.length || !bulkCategory) return;
    await bulkAssignCategory({ leadIds: selectedIds, category: bulkCategory });
    setSelectedIds([]);
    setBulkCategory('');
    await fetchConfigAndLeads();
  }

  async function handleExport() {
    const blob = await exportLeadsExcel({
      search: debouncedSearch || undefined,
      category: categoryFilter || undefined,
      stage: stageFilter || undefined,
    });
    triggerBlobDownload(blob, 'arihant-leads.xlsx');
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    await deleteLead(deleteTarget._id);
    setDeleteTarget(null);
    await fetchConfigAndLeads();
  }

  const columns = [
    ...(canEdit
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
      key: 'leadName',
      header: 'Lead Name',
      render: (row) => <strong>{row.leadName}</strong>,
    },
    {
      key: 'companyName',
      header: 'Company',
      render: (row) => row.companyName || '-',
    },
    {
      key: 'mobileNumber',
      header: 'Mobile',
      render: (row) => row.mobileNumber || '-',
    },
    {
      key: 'email',
      header: 'Email',
      render: (row) => row.email || '-',
    },
    {
      key: 'category',
      header: 'Category',
      render: (row) => <StatusBadge label={row.category} />,
    },
    {
      key: 'currentStage',
      header: 'Current Stage',
      render: (row) => <StatusBadge label={row.currentStage} variant="badge-new" />,
    },
    {
      key: 'followUpDate',
      header: 'Follow-Up',
      render: (row) => formatDate(row.followUpDate),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="lead-row-actions" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            title="View Details"
            aria-label="View Details"
            onClick={() => navigate(`/leads/${row._id}`)}
          >
            <Eye size={14} />
          </button>
          {canEdit && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              title="Edit Lead"
              aria-label="Edit Lead"
              onClick={() => {
                setEditingLead(row);
                setFormOpen(true);
              }}
            >
              <Edit2 size={14} />
            </button>
          )}
          {canDelete && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              title="Delete Lead"
              aria-label="Delete Lead"
              onClick={() => setDeleteTarget(row)}
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Lead Management</h1>
          <p className="page-subtitle">
            Organise incoming business enquiries, categories, stages, and bulk records.
          </p>
        </div>

        <div className="lead-header-actions">
          {canAdd && (
            <button type="button" className="btn btn-secondary" onClick={() => setImportOpen(true)}>
              <Upload size={15} /> Bulk Import
            </button>
          )}
          {canExport && (
            <button type="button" className="btn btn-secondary" onClick={handleExport}>
              <Download size={15} /> Export Excel
            </button>
          )}
          {canAdd && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setEditingLead(null);
                setFormOpen(true);
              }}
            >
              <Plus size={16} /> Add Lead
            </button>
          )}
        </div>
      </div>

      {error && <div className="alert-error leads-error">{error}</div>}

      <FilterBar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          resetPage();
        }}
        searchPlaceholder="Search lead, company, mobile, email..."
        filters={[
          {
            key: 'category',
            label: 'Categories',
            value: categoryFilter,
            onChange: (val) => {
              setCategoryFilter(val);
              resetPage();
            },
            options: categories,
          },
          {
            key: 'stage',
            label: 'Stages',
            value: stageFilter,
            onChange: (val) => {
              setStageFilter(val);
              resetPage();
            },
            options: stages,
          },
          {
            key: 'leadSource',
            label: 'Sources',
            value: sourceFilter,
            onChange: (val) => {
              setSourceFilter(val);
              resetPage();
            },
            options: leadSources,
          },
          {
            key: 'type',
            label: 'Types',
            value: typeFilter,
            onChange: (val) => {
              setTypeFilter(val);
              resetPage();
            },
            options: [
              { value: 'false', label: 'Qualified Leads' },
              { value: 'true', label: 'Prospects' },
            ],
          },
        ]}
        onReset={() => {
          setSearch('');
          setCategoryFilter('');
          setStageFilter('');
          setSourceFilter('');
          setTypeFilter('');
          resetPage();
        }}
        actions={
          canEdit && (
            <div className="lead-bulk-bar">
              {canSendComm && selectedIds.length === 0 && leads.length > 0 && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={selectingBatch}
                  onClick={handleSelectNext100}
                >
                  <MessageSquare size={13} /> {selectingBatch ? 'Selecting...' : 'Select Batch (100)'}
                </button>
              )}
              {selectedIds.length > 0 && (
                <>
                  <span>{selectedIds.length} selected</span>
                  <GlassSelect
                    value={bulkCategory}
                    onChange={setBulkCategory}
                    options={categories}
                    placeholder="Assign Category"
                  />
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={!bulkCategory}
                    onClick={handleBulkCategoryApply}
                  >
                    <Layers size={13} /> Apply
                  </button>
                  {canSendComm && (
                    <>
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
                    </>
                  )}
                </>
              )}
            </div>
          )
        }
      />

      <DataTable
        columns={columns}
        rows={leads}
        loading={loading}
        meta={meta}
        onPageChange={setPage}
        onLimitChange={(nextLimit) => {
          setLimit(nextLimit);
          resetPage();
        }}
        onRowClick={(row) => navigate(`/leads/${row._id}`)}
      />

      <LeadFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSaveLead}
        initialLead={editingLead}
        categories={categories}
        stages={stages}
      />

      <BulkImportModal
        isOpen={importOpen}
        onClose={() => setImportOpen(false)}
        title="Bulk Import Leads (Excel / CSV)"
        hint="Required columns: lead_name, mobile_number. Optional: company_name, contact_person, email, lead_source, category, current_stage, requirement_details."
        onUpload={async (file) => {
          const res = await bulkImportLeads(file);
          await fetchConfigAndLeads();
          return res;
        }}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Lead"
        message={`Are you sure you want to delete '${deleteTarget?.leadName}'?`}
        confirmLabel="Delete"
      />

      <WhatsAppModal
        isOpen={bulkWaOpen}
        onClose={() => setBulkWaOpen(false)}
        entityType="Lead"
        entityIds={selectedIds}
        onSuccess={() => setSelectedIds([])}
      />

      <EmailModal
        isOpen={bulkEmailOpen}
        onClose={() => setBulkEmailOpen(false)}
        entityType="Lead"
        entityIds={selectedIds}
        onSuccess={() => setSelectedIds([])}
      />
    </div>
  );
}
