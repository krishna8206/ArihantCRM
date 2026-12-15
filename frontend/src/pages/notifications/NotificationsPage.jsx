import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, ExternalLink } from 'lucide-react';
import { FilterBar } from '../../components/common/FilterBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Loader } from '../../components/common/Loader';
import { EmptyState } from '../../components/common/EmptyState';
import { useAuth } from '../../hooks/useAuth';
import { useNotifications } from '../../hooks/useNotifications';
import { MODULES, PERMISSIONS } from '../../config/constants';
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/notificationService';
import { formatDateTime } from '../../utils/formatters';
import './NotificationsPage.css';

const NOTIFICATION_TYPES = [
  'UPCOMING_FOLLOWUP',
  'OVERDUE_FOLLOWUP',
  'STALLED_LEAD',
  'ORDER_DELAYED',
  'ORDER_STATUS',
  'LEDGER_REMINDER',
];

export function NotificationsPage() {
  const navigate = useNavigate();
  const { can } = useAuth();
  const canEdit = can(MODULES.NOTIFICATIONS, PERMISSIONS.EDIT);
  const { refreshUnreadCount } = useNotifications();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('');
  const [readFilter, setReadFilter] = useState('');

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listNotifications({
        limit: 50,
        type: typeFilter || undefined,
        isRead: readFilter || undefined,
      });
      setNotifications(res.data?.notifications || []);
      setUnreadCount(res.data?.unreadCount || 0);
    } finally {
      setLoading(false);
    }
  }, [typeFilter, readFilter]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  async function handleMarkRead(id) {
    await markNotificationRead(id);
    await Promise.all([fetchList(), refreshUnreadCount()]);
  }

  async function handleMarkAllRead() {
    await markAllNotificationsRead();
    await Promise.all([fetchList(), refreshUnreadCount()]);
  }

  function handleOpenEntity(n) {
    if (!n.entityType || !n.entityId) return;
    if (n.entityType === 'Lead') navigate(`/leads/${n.entityId}`);
    else if (n.entityType === 'FollowUp') navigate('/follow-ups');
    else if (n.entityType === 'Order') navigate(`/orders/${n.entityId}`);
    else if (n.entityType === 'LedgerAccount') navigate(`/ledger/accounts/${n.entityId}`);
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Notifications &amp; Reminders ({unreadCount} unread)</h1>
          <p className="page-subtitle">
            Automated alerts for follow-ups, stalled leads, delayed orders, and ledger reminders.
          </p>
        </div>

        {canEdit && unreadCount > 0 && (
          <button type="button" className="btn btn-primary" onClick={handleMarkAllRead}>
            <CheckCheck size={16} /> Mark All Read
          </button>
        )}
      </div>

      <FilterBar
        filters={[
          {
            key: 'type',
            label: 'Alert Types',
            value: typeFilter,
            onChange: setTypeFilter,
            options: NOTIFICATION_TYPES,
          },
          {
            key: 'isRead',
            label: 'Read Status',
            value: readFilter,
            onChange: setReadFilter,
            options: [
              { value: 'false', label: 'Unread' },
              { value: 'true', label: 'Read' },
            ],
          },
        ]}
        onReset={() => {
          setTypeFilter('');
          setReadFilter('');
        }}
      />

      {loading ? (
        <div className="card">
          <Loader />
        </div>
      ) : notifications.length === 0 ? (
        <div className="card">
          <EmptyState
            title="No notifications"
            description="You are all caught up on reminders and alerts."
          />
        </div>
      ) : (
        <div className="notif-list">
          {notifications.map((n) => (
            <div
              key={n._id}
              className={`card notif-item ${n.isRead ? 'notif-read' : 'notif-unread'}`}
            >
              <div className="notif-icon-wrap">
                <Bell size={18} />
              </div>

              <div className="notif-content">
                <div className="notif-top">
                  <strong>{n.title}</strong>
                  <div className="notif-badges">
                    <StatusBadge
                      label={n.type}
                      variant={
                        n.type.includes('OVERDUE') || n.type.includes('DELAYED')
                          ? 'badge-hot'
                          : 'badge-new'
                      }
                    />
                    {!n.isRead && <StatusBadge label="Unread" variant="badge-warm" />}
                  </div>
                </div>
                <p>{n.message}</p>
                <span className="notif-time">{formatDateTime(n.createdAt)}</span>
              </div>

              <div className="notif-actions">
                {n.entityType && n.entityId && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleOpenEntity(n)}
                  >
                    <ExternalLink size={13} /> Open
                  </button>
                )}
                {canEdit && !n.isRead && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => handleMarkRead(n._id)}
                  >
                    Mark Read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
