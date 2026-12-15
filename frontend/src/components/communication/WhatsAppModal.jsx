import { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { Modal } from '../common/Modal';
import { sendBulkCommunication, sendCommunication } from '../../services/communicationService';
import './CommunicationModal.css';

export function WhatsAppModal({
  isOpen,
  onClose,
  entityType,
  entityId = null,
  entityIds = null,
  defaultPhone = '',
  onSuccess = null,
}) {
  const isBulk = Array.isArray(entityIds) && entityIds.length > 0;
  const [recipientAddress, setRecipientAddress] = useState(defaultPhone);
  const [messageBody, setMessageBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setRecipientAddress(defaultPhone || '');
    setMessageBody('');
    setError('');
  }, [isOpen, defaultPhone]);

  function buildWhatsAppWebUrl(phone, text) {
    const digits = String(phone || '').replace(/[^\d]/g, '');
    const withCountry = digits.length === 10 ? `91${digits}` : digits;
    return `https://wa.me/${withCountry}?text=${encodeURIComponent(text)}`;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (isBulk) {
        await sendBulkCommunication({
          channel: 'WhatsApp',
          entityType,
          entityIds,
          messageBody,
        });
      } else {
        const log = await sendCommunication({
          channel: 'WhatsApp',
          entityType,
          entityId,
          recipientAddress: recipientAddress || undefined,
          messageBody,
        });
        if (log?.providerMessageId?.startsWith('sim-wa-')) {
          const targetPhone = log.recipientAddress || recipientAddress;
          window.open(buildWhatsAppWebUrl(targetPhone, messageBody), '_blank', 'noopener,noreferrer');
        }
      }
      if (onSuccess) await onSuccess();
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send WhatsApp message.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isBulk ? `Bulk WhatsApp (${entityIds.length} records)` : 'Send WhatsApp Message'}
      size="sm"
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" form="whatsapp-form" className="btn btn-primary" disabled={submitting}>
            <Send size={14} /> {submitting ? 'Sending...' : 'Send WhatsApp'}
          </button>
        </>
      }
    >
      <form id="whatsapp-form" className="comm-modal-form" onSubmit={handleSubmit}>
        {error && <div className="alert-error">{error}</div>}

        {!isBulk && (
          <div className="form-field">
            <label className="form-label">Recipient Mobile</label>
            <input
              type="text"
              className="form-input"
              value={recipientAddress}
              onChange={(e) => setRecipientAddress(e.target.value)}
              placeholder="e.g. +919876543210"
              required
            />
          </div>
        )}

        <div className="form-field">
          <label className="form-label">Message *</label>
          <textarea
            className="form-textarea"
            rows={4}
            value={messageBody}
            onChange={(e) => setMessageBody(e.target.value)}
            placeholder="Write WhatsApp message..."
            required
          />
        </div>
      </form>
    </Modal>
  );
}
