import { Inbox } from 'lucide-react';
import './EmptyState.css';

export function EmptyState({
  title = 'No records found',
  description = 'Try adjusting your search or filter criteria.',
  action = null,
}) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">
        <Inbox size={28} />
      </div>
      <h3 className="empty-state-title">{title}</h3>
      <p className="empty-state-desc">{description}</p>
      {action && <div className="empty-state-action">{action}</div>}
    </div>
  );
}
