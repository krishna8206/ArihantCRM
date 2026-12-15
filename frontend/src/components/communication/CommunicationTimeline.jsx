import { useCallback, useEffect, useState } from 'react';
import { Mail, MessageSquare } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { WhatsAppModal } from './WhatsAppModal';
import { EmailModal } from './EmailModal';
import { useAuth } from '../../hooks/useAuth';
import { MODULES, PERMISSIONS } from '../../config/constants';
import { listCommunicationHistory } from '../../services/communicationService';
import { formatDateTime } from '../../utils/formatters';
import './CommunicationTimeline.css';

export function CommunicationTimeline({
  entityType,
  entityId,
  defaultPhone = '',
  defaultEmail = '',
}) {
  const { can } = useAuth();
  const canView = can(MODULES.COMMUNICATIONS, PERMISSIONS.VIEW);
  const canSend = can(MODULES.COMMUNICATIONS, PERMISSIONS.ADD);

  const [logs, setLogs] = useState([]);
  const [waOpen, setWaOpen] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);

  const fetchLogs = useCallback(async () => {
    if (!canView || !entityId) return;
    try {
      const res = await listCommunicationHistory({ entityType, entityId, limit: 30 });
      setLogs(res.data || []);
    } catch {
      // Ignore if unauthorized
    }
  }, [canView, entityType, entityId]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  if (!canView) return null;

  return (
    <div className="card comm-timeline-card">
      <div className="comm-timeline-header">
        <h3>WhatsApp &amp; Email History ({logs.length})</h3>
        {canSend && (
          <div className="comm-timeline-actions">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setWaOpen(true)}>
              <MessageSquare size={14} /> WhatsApp
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setEmailOpen(true)}
            >
              <Mail size={14} /> Email
            </button>
          </div>
        )}
      </div>

      {logs.length === 0 ? (
        <p className="page-subtitle">No WhatsApp or Email communications logged yet.</p>
      ) : (
        <div className="comm-timeline-list">
          {logs.map((log) => (
            <div key={log._id} className="comm-timeline-item">
              <div className="comm-timeline-top">
                <div className="comm-timeline-badges">
                  <StatusBadge
                    label={log.channel}
                    variant={log.channel === 'WhatsApp' ? 'badge-success' : 'badge-new'}
                  />
                  <StatusBadge label={log.direction} />
                  <StatusBadge label={log.status} />
                </div>
                <span>{formatDateTime(log.createdAt)}</span>
              </div>
              {log.subject && <strong>{log.subject}</strong>}
              <p>{log.messageBody}</p>
              {log.errorReason && <span className="comm-error-reason">Error: {log.errorReason}</span>}
              <span>To/From: {log.recipientAddress}</span>
            </div>
          ))}
        </div>
      )}

      <WhatsAppModal
        isOpen={waOpen}
        onClose={() => setWaOpen(false)}
        entityType={entityType}
        entityId={entityId}
        defaultPhone={defaultPhone}
        onSuccess={fetchLogs}
      />

      <EmailModal
        isOpen={emailOpen}
        onClose={() => setEmailOpen(false)}
        entityType={entityType}
        entityId={entityId}
        defaultEmail={defaultEmail}
        onSuccess={fetchLogs}
      />
    </div>
  );
}
