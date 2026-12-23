import { useEffect, useMemo, useState } from 'react';
import { Modal } from '../../components/common/Modal';
import { GlassSelect } from '../../components/common/GlassSelect';
import { useConfig } from '../../hooks/useConfig';
import { DEFAULT_LEAD_CATEGORIES, DEFAULT_LEAD_STAGES } from '../../config/constants';
import './LeadFormModal.css';

export function LeadFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialLead = null,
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
    productName: '',
    quantity: '',
    isProspect: false,
    category: categories[0] || 'New Lead',
    currentStage: stages[0] || 'Enquiry Received',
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
      setForm({
        leadName: initialLead.leadName || '',
        companyName: initialLead.companyName || '',
        contactPerson: initialLead.contactPerson || '',
        mobileNumber: initialLead.mobileNumber || '',
        email: initialLead.email || '',
        businessAddress: initialLead.businessAddress || '',
        leadSource: initialLead.leadSource || leadSources[0] || 'Direct',
        productName: initialLead.productName || '',
        quantity: initialLead.quantity || '',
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
        productName: '',
        quantity: '',
        isProspect: false,
        category: categories[0] || 'New Lead',
        currentStage: stages[0] || 'Enquiry Received',
        followUpDate: '',
        requirementDetails: '',
        enquiryDescription: '',
        internalRemarks: '',
      });
    }
  }, [isOpen, initialLead, categories, stages, leadSources]);

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = { ...form };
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
        {error && <div className="alert-error">{error}</div>}

        <div className="form-grid">
          <div className="form-field">
            <label className="form-label" htmlFor="lead-name">Lead Name *</label>
            <input
              id="lead-name"
              name="leadName"
              type="text"
              className="form-input"
              value={form.leadName}
              onChange={(e) => setField('leadName', e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="lead-company">Company Name</label>
            <input
              id="lead-company"
              name="companyName"
              type="text"
              className="form-input"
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
            <label className="form-label" htmlFor="lead-mobile">Mobile Number *</label>
            <input
              id="lead-mobile"
              name="mobileNumber"
              type="text"
              className="form-input"
              value={form.mobileNumber}
              onChange={(e) => setField('mobileNumber', e.target.value)}
              required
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
            <label className="form-label" htmlFor="lead-product">Product Name</label>
            <input
              id="lead-product"
              name="productName"
              type="text"
              className="form-input"
              placeholder="e.g., Bearing, Grease, Lathe"
              value={form.productName}
              onChange={(e) => setField('productName', e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="lead-quantity">Quantity</label>
            <input
              id="lead-quantity"
              name="quantity"
              type="text"
              className="form-input"
              placeholder="e.g., 50 kg, 2 Units"
              value={form.quantity}
              onChange={(e) => setField('quantity', e.target.value)}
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
