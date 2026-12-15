import { useEffect, useState } from 'react';
import { Mail } from 'lucide-react';
import { Modal } from '../common/Modal';
import { sendBulkCommunication, sendCommunication } from '../../services/communicationService';
import './CommunicationModal.css';

export function EmailModal({
  isOpen,
  onClose,
  entityType,
  entityId = null,
  entityIds = null,
  defaultEmail = '',
  onSuccess = null,
}) {
  const isBulk = Array.isArray(entityIds) && entityIds.length > 0;
  const [recipientAddress, setRecipientAddress] = useState(defaultEmail);
  const [subject, setSubject] = useState('');
  const [messageBody, setMessageBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setRecipientAddress(defaultEmail || '');
    setSubject('');
    setMessageBody('');
    setError('');
  }, [isOpen, defaultEmail]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (isBulk) {
        await sendBulkCommunication({
          channel: 'Email',
          entityType,
          entityIds,
          subject,
          messageBody,
        });
        if (onSuccess) await onSuccess();
        onClose();
      } else {
        const res = await sendCommunication({
          channel: 'Email',
          entityType,
          entityId,
          recipientAddress: recipientAddress || undefined,
          subject,
          messageBody,
        });
        if (onSuccess) await onSuccess();
        if (res?.status === 'Queued' || res?.status === 'Failed') {
          setError(
            res.errorReason ||
              `Email was ${res.status.toLowerCase()} and not delivered. Configure SMTP in Company Settings.`
          );
          return;
        }
        onClose();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send email.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isBulk ? `Bulk Email (${entityIds.length} records)` : 'Send Email'}
      size="md"
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" form="email-form" className="btn btn-primary" disabled={submitting}>
            <Mail size={14} /> {submitting ? 'Sending...' : 'Send Email'}
          </button>
        </>
      }
    >
      <form id="email-form" className="comm-modal-form" onSubmit={handleSubmit}>
        {error && <div className="alert-error">{error}</div>}

        {!isBulk && (
          <div className="form-field">
            <label className="form-label">Recipient Email *</label>
            <input
              type="email"
              className="form-input"
              value={recipientAddress}
              onChange={(e) => setRecipientAddress(e.target.value)}
              required
            />
          </div>
        )}

        <div className="form-field">
          <label className="form-label">Subject *</label>
          <input
            type="text"
            className="form-input"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            required
          />
        </div>

        <div className="form-field">
          <label className="form-label">Email Body *</label>
          <textarea
            className="form-textarea"
            rows={5}
            value={messageBody}
            onChange={(e) => setMessageBody(e.target.value)}
            required
          />
        </div>
      </form>
    </Modal>
  );
}
