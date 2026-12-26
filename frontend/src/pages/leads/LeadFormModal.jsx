import { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Modal } from '../../components/common/Modal';
import { GlassSelect } from '../../components/common/GlassSelect';
import { useConfig } from '../../hooks/useConfig';
import { DEFAULT_LEAD_CATEGORIES, DEFAULT_LEAD_STAGES } from '../../config/constants';
import './LeadFormModal.css';

const EMPTY_ITEM = { itemName: '', quantityOrSize: '', rate: '' };

export function LeadFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialLead = null,
  defaultStage = null,
  categories = DEFAULT_LEAD_CATEGORIES,
  stages = DEFAULT_LEAD_STAGES,
}) {
  const { config } = useConfig();
  const leadSources = useMemo(
    () => config.leadSources || ['Direct', 'Website', 'Referral', 'IndiaMART'],
    [config.leadSources]
  );
  const isEdit = Boolean(initialLead);
  const [form, setForm] = useState({
    leadName: '',
    companyName: '',
    contactPerson: '',
    mobileNumber: '',
    email: '',
    businessAddress: '',
    leadSource: leadSources[0] || 'Direct',
    items: [{ ...EMPTY_ITEM }],
    isProspect: false,
    category: categories[0] || 'New Lead',
    currentStage: defaultStage || stages[0] || 'Enquiry Received',
    followUpDate: '',
    requirementDetails: '',
    enquiryDescription: '',
    internalRemarks: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialLead) {
      const existingItems =
        Array.isArray(initialLead.items) && initialLead.items.length > 0
          ? initialLead.items.map((item) => ({
              itemName: item.itemName || '',
              quantityOrSize: item.quantityOrSize || '',
              rate: item.rate ?? '',
            }))
          : initialLead.productName || initialLead.quantity
            ? [
                {
                  itemName: initialLead.productName || '',
                  quantityOrSize: initialLead.quantity || '',
                  rate: '',
                },
              ]
            : [{ ...EMPTY_ITEM }];

      setForm({
        leadName: initialLead.leadName || '',
        companyName: initialLead.companyName || '',
        contactPerson: initialLead.contactPerson || '',
        mobileNumber: initialLead.mobileNumber || '',
        email: initialLead.email || '',
        businessAddress: initialLead.businessAddress || '',
        leadSource: initialLead.leadSource || leadSources[0] || 'Direct',
        items: existingItems,
        isProspect: Boolean(initialLead.isProspect),
        category: initialLead.category || categories[0] || 'New Lead',
        currentStage: initialLead.currentStage || stages[0] || 'Enquiry Received',
        followUpDate: initialLead.followUpDate
          ? new Date(initialLead.followUpDate).toISOString().split('T')[0]
          : '',
        requirementDetails: initialLead.requirementDetails || '',
        enquiryDescription: initialLead.enquiryDescription || '',
        internalRemarks: initialLead.internalRemarks || '',
      });
    } else {
      setForm({
        leadName: '',
        companyName: '',
        contactPerson: '',
        mobileNumber: '',
        email: '',
        businessAddress: '',
        leadSource: leadSources[0] || 'Direct',
        items: [{ ...EMPTY_ITEM }],
        isProspect: false,
        category: categories[0] || 'New Lead',
        currentStage: defaultStage || stages[0] || 'Enquiry Received',
        followUpDate: '',
        requirementDetails: '',
        enquiryDescription: '',
        internalRemarks: '',
      });
    }
  }, [isOpen, initialLead, defaultStage, categories, stages, leadSources]);

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function updateItem(index, key, value) {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((item, i) => (i === index ? { ...item, [key]: value } : item)),
    }));
  }

  function addItemRow() {
    setForm((prev) => ({
      ...prev,
      items: [...prev.items, { ...EMPTY_ITEM }],
    }));
  }

  function removeItemRow(index) {
    setForm((prev) => {
      if (prev.items.length <= 1) {
        return { ...prev, items: [{ ...EMPTY_ITEM }] };
      }
      return { ...prev, items: prev.items.filter((_, i) => i !== index) };
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.leadName.trim() && !form.companyName.trim()) {
      setError('Please enter either a Lead / Person Name or a Company Name.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const cleanedItems = form.items
        .map((item) => ({
          itemName: String(item.itemName || '').trim(),
          quantityOrSize: String(item.quantityOrSize || '').trim(),
          rate: Number(item.rate || 0) || 0,
        }))
        .filter((item) => item.itemName || item.quantityOrSize);

      const payload = {
        ...form,
        items: cleanedItems,
        productName: cleanedItems.map((i) => i.itemName).filter(Boolean).join(', '),
        quantity: cleanedItems.map((i) => i.quantityOrSize).filter(Boolean).join(', '),
      };
      if (!payload.followUpDate) delete payload.followUpDate;
      if (isEdit) delete payload.currentStage;
      await onSubmit(payload);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save lead.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? `Edit Lead — ${initialLead.leadName}` : 'Add New Lead'}
      size="lg"
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" form="lead-form" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Lead'}
          </button>
        </>
      }
    >
      <form id="lead-form" className="lead-form" onSubmit={handleSubmit}>
        {!isEdit && (
          <div className="lead-stage-banner">
            <span>Target Pipeline Stage:</span>
            <strong>{form.currentStage}</strong>
          </div>
        )}
        {error && <div className="alert-error">{error}</div>}

        <div className="form-grid">
          <div className="form-field">
            <label className="form-label" htmlFor="lead-name">Lead / Person Name</label>
            <input
              id="lead-name"
              name="leadName"
              type="text"
              className="form-input"
              placeholder="Required if Company Name is blank"
              value={form.leadName}
              onChange={(e) => setField('leadName', e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="lead-company">Company Name</label>
            <input
              id="lead-company"
              name="companyName"
              type="text"
              className="form-input"
              placeholder="e.g., XYZ Pvt Ltd"
              value={form.companyName}
              onChange={(e) => setField('companyName', e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="lead-contact">Contact Person</label>
            <input
              id="lead-contact"
              name="contactPerson"
              type="text"
              className="form-input"
              value={form.contactPerson}
              onChange={(e) => setField('contactPerson', e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="lead-mobile">Mobile Number</label>
            <input
              id="lead-mobile"
              name="mobileNumber"
              type="text"
              className="form-input"
              value={form.mobileNumber}
              onChange={(e) => setField('mobileNumber', e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="lead-email">Email Address</label>
            <input
              id="lead-email"
              name="email"
              type="email"
              className="form-input"
              value={form.email}
              onChange={(e) => setField('email', e.target.value)}
            />
          </div>

          <div className="form-field">
            <span className="form-label">Lead Source</span>
            <GlassSelect
              value={form.leadSource}
              onChange={(val) => setField('leadSource', val)}
              options={
                leadSources.includes(form.leadSource) || !form.leadSource
                  ? leadSources
                  : [form.leadSource, ...leadSources]
              }
              placeholder="Select Lead Source"
            />
          </div>

          <div className="form-field">
            <span className="form-label">Lead Category</span>
            <GlassSelect
              value={form.category}
              onChange={(val) => setField('category', val)}
              options={categories}
            />
          </div>

          {!isEdit && (
            <div className="form-field">
              <span className="form-label">Initial Process Stage</span>
              <GlassSelect
                value={form.currentStage}
                onChange={(val) => setField('currentStage', val)}
                options={stages}
              />
            </div>
          )}

          <div className="form-field">
            <label className="form-label" htmlFor="lead-followup-date">Next Follow-Up Date</label>
            <input
              id="lead-followup-date"
              name="followUpDate"
              type="date"
              className="form-input"
              value={form.followUpDate}
              onChange={(e) => setField('followUpDate', e.target.value)}
            />
          </div>
        </div>

        <div className="lead-items-box">
          <div className="lead-items-header">
            <span className="form-label">Inquired Items (Manual Entry)</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={addItemRow}>
              <Plus size={14} /> Add Item
            </button>
          </div>
          <div className="lead-items-table-wrap">
            <table className="lead-items-table">
              <thead>
                <tr>
                  <th>Item Name</th>
                  <th>Qty / Size</th>
                  <th>Rate (INR)</th>
                  <th aria-label="Remove" />
                </tr>
              </thead>
              <tbody>
                {form.items.map((item, idx) => (
                  <tr key={idx}>
                    <td>
                      <input
                        type="text"
                        className="form-input"
                        aria-label={`Item Name ${idx + 1}`}
                        placeholder='e.g., Stretch Film'
                        value={item.itemName}
                        onChange={(e) => updateItem(idx, 'itemName', e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        className="form-input"
                        aria-label={`Qty / Size ${idx + 1}`}
                        placeholder='e.g., 500kg 18"'
                        value={item.quantityOrSize}
                        onChange={(e) => updateItem(idx, 'quantityOrSize', e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        className="form-input"
                        aria-label={`Rate ${idx + 1}`}
                        placeholder="0.00"
                        value={item.rate}
                        onChange={(e) => updateItem(idx, 'rate', e.target.value)}
                      />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        title="Remove row"
                        aria-label={`Remove item ${idx + 1}`}
                        onClick={() => removeItemRow(idx)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor="lead-address">Business Address</label>
          <input
            id="lead-address"
            name="businessAddress"
            type="text"
            className="form-input"
            value={form.businessAddress}
            onChange={(e) => setField('businessAddress', e.target.value)}
          />
        </div>

        <div className="form-grid">
          <div className="form-field">
            <label className="form-label" htmlFor="lead-requirement">Requirement Details</label>
            <textarea
              id="lead-requirement"
              name="requirementDetails"
              className="form-textarea"
              rows={3}
              value={form.requirementDetails}
              onChange={(e) => setField('requirementDetails', e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="lead-enquiry">Enquiry Description</label>
            <textarea
              id="lead-enquiry"
              name="enquiryDescription"
              className="form-textarea"
              rows={3}
              value={form.enquiryDescription}
              onChange={(e) => setField('enquiryDescription', e.target.value)}
            />
          </div>
        </div>

        <div className="form-field">
          <label className="lead-prospect-check" htmlFor="lead-prospect">
            <input
              id="lead-prospect"
              name="isProspect"
              type="checkbox"
              checked={Boolean(form.isProspect)}
              onChange={(e) => setField('isProspect', e.target.checked)}
            />
            <span>Mark as Prospect (raw / unqualified contact before enquiry)</span>
          </label>
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor="lead-remarks">Internal Remarks</label>
          <textarea
            id="lead-remarks"
            name="internalRemarks"
            className="form-textarea"
            rows={2}
            value={form.internalRemarks}
            onChange={(e) => setField('internalRemarks', e.target.value)}
          />
        </div>
      </form>
    </Modal>
  );
}
