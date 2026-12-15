import { useEffect, useState } from 'react';
import { Modal } from '../../components/common/Modal';
import { GlassSelect } from '../../components/common/GlassSelect';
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
  const isEdit = Boolean(initialLead);
  const [form, setForm] = useState({
    leadName: '',
    companyName: '',
    contactPerson: '',
    mobileNumber: '',
    email: '',
    businessAddress: '',
    leadSource: 'Direct',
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
        leadSource: initialLead.leadSource || 'Direct',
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
        leadSource: 'Direct',
        category: categories[0] || 'New Lead',
        currentStage: stages[0] || 'Enquiry Received',
        followUpDate: '',
        requirementDetails: '',
        enquiryDescription: '',
        internalRemarks: '',
      });
    }
  }, [isOpen, initialLead, categories, stages]);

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
            <label className="form-label">Lead Name *</label>
            <input
              type="text"
              className="form-input"
              value={form.leadName}
              onChange={(e) => setField('leadName', e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label">Company Name</label>
            <input
              type="text"
              className="form-input"
              value={form.companyName}
              onChange={(e) => setField('companyName', e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label">Contact Person</label>
            <input
              type="text"
              className="form-input"
              value={form.contactPerson}
              onChange={(e) => setField('contactPerson', e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label">Mobile Number *</label>
            <input
              type="text"
              className="form-input"
              value={form.mobileNumber}
              onChange={(e) => setField('mobileNumber', e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className="form-input"
              value={form.email}
              onChange={(e) => setField('email', e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label">Lead Source</label>
            <input
              type="text"
              className="form-input"
              value={form.leadSource}
              onChange={(e) => setField('leadSource', e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label">Lead Category</label>
            <GlassSelect
              value={form.category}
              onChange={(val) => setField('category', val)}
              options={categories}
            />
          </div>

          {!isEdit && (
            <div className="form-field">
              <label className="form-label">Initial Process Stage</label>
              <GlassSelect
                value={form.currentStage}
                onChange={(val) => setField('currentStage', val)}
                options={stages}
              />
            </div>
          )}

          <div className="form-field">
            <label className="form-label">Next Follow-Up Date</label>
            <input
              type="date"
              className="form-input"
              value={form.followUpDate}
              onChange={(e) => setField('followUpDate', e.target.value)}
            />
          </div>
        </div>

        <div className="form-field">
          <label className="form-label">Business Address</label>
          <input
            type="text"
            className="form-input"
            value={form.businessAddress}
            onChange={(e) => setField('businessAddress', e.target.value)}
          />
        </div>

        <div className="form-grid">
          <div className="form-field">
            <label className="form-label">Requirement Details</label>
            <textarea
              className="form-textarea"
              rows={3}
              value={form.requirementDetails}
              onChange={(e) => setField('requirementDetails', e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label">Enquiry Description</label>
            <textarea
              className="form-textarea"
              rows={3}
              value={form.enquiryDescription}
              onChange={(e) => setField('enquiryDescription', e.target.value)}
            />
          </div>
        </div>

        <div className="form-field">
          <label className="form-label">Internal Remarks</label>
          <textarea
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
