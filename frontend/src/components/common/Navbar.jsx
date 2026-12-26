import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, KeyRound, LogOut, Menu, UserCircle } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useConfig } from '../../hooks/useConfig';
import { useNotifications } from '../../hooks/useNotifications';
import { MODULES, PERMISSIONS } from '../../config/constants';
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/notificationService';
import { StatusBadge } from './StatusBadge';
import { ChangePasswordModal } from './ChangePasswordModal';
import { formatDateTime } from '../../utils/formatters';
import './Navbar.css';

export function Navbar({ unreadCount = 0, onMenuClick }) {
  const { user, logout, can } = useAuth();
  const { config } = useConfig();
  const { refreshUnreadCount } = useNotifications();
  const navigate = useNavigate();

  const canViewNotifs = can(MODULES.NOTIFICATIONS, PERMISSIONS.VIEW);
  const canEditNotifs = can(MODULES.NOTIFICATIONS, PERMISSIONS.EDIT);

  const [open, setOpen] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [popoverPos, setPopoverPos] = useState({ top: 78, right: 24 });
  const bellRef = useRef(null);
  const popoverRef = useRef(null);

  const roleLabel = typeof user?.role === 'string' ? user.role : user?.role?.name;

  async function loadPopoverNotifications() {
    if (!canViewNotifs) return;
    setLoading(true);
    try {
      const res = await listNotifications({ limit: 15 });
      setItems(res.data?.notifications || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!open) return undefined;

    function updatePosition() {
      if (!bellRef.current) return;
      const rect = bellRef.current.getBoundingClientRect();
      setPopoverPos({
        top: rect.bottom + 10,
        right: Math.max(12, window.innerWidth - rect.right),
      });
    }

    updatePosition();
    loadPopoverNotifications();

    function handleOutside(e) {
      if (
        bellRef.current?.contains(e.target) ||
        popoverRef.current?.contains(e.target)
      ) {
        return;
      }
      setOpen(false);
    }

    function handleKey(e) {
      if (e.key === 'Escape') setOpen(false);
    }

    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    window.addEventListener('resize', updatePosition);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', updatePosition);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  async function handleMarkAllRead() {
    await markAllNotificationsRead();
    await Promise.all([loadPopoverNotifications(), refreshUnreadCount()]);
  }

  async function handleNotificationClick(n) {
    if (canEditNotifs && !n.isRead) {
      await markNotificationRead(n._id);
      await refreshUnreadCount();
    }
    setOpen(false);
    if (!n.entityType || !n.entityId) return;
    if (n.entityType === 'Lead') navigate(`/leads/${n.entityId}`);
    else if (n.entityType === 'FollowUp') navigate('/follow-ups');
    else if (n.entityType === 'Order') navigate(`/orders/${n.entityId}`);
    else if (n.entityType === 'LedgerAccount') navigate(`/ledger/accounts/${n.entityId}`);
  }

  return (
    <header className="navbar">
      <div className="navbar-left">
        <button
          type="button"
          className="navbar-menu-btn"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
        >
          <Menu size={19} />
        </button>
        <span className="navbar-company">{config.companyName}</span>
      </div>

      <div className="navbar-right">
        <button
          ref={bellRef}
          type="button"
          className={`navbar-icon-btn ${open ? 'navbar-icon-active' : ''}`}
          onClick={() => setOpen((prev) => !prev)}
          title="Notifications"
          aria-label="Notifications"
        >
          <Bell size={18} />
          {unreadCount > 0 && <span className="navbar-badge">{unreadCount}</span>}
        </button>

        <div className="navbar-user">
          <UserCircle size={22} className="navbar-user-icon" />
          <div className="navbar-user-info">
            <strong>{user?.name || 'User'}</strong>
            <span>{roleLabel || 'Member'}</span>
          </div>
        </div>

        <button
          type="button"
          className="navbar-icon-btn"
          onClick={() => setPwOpen(true)}
          title="Change Password"
          aria-label="Change Password"
        >
          <KeyRound size={17} />
        </button>

        <button type="button" className="btn btn-secondary btn-sm navbar-logout-btn" onClick={handleLogout}>
          <LogOut size={14} /> <span className="navbar-logout-text">Logout</span>
        </button>
      </div>

      <ChangePasswordModal isOpen={pwOpen} onClose={() => setPwOpen(false)} />

      {open &&
        createPortal(
          <div
            ref={popoverRef}
            className="notif-popover"
            style={{ top: `${popoverPos.top}px`, right: `${popoverPos.right}px` }}
          >
            <div className="notif-popover-header">
              <strong>Notifications ({unreadCount} unread)</strong>
              {canEditNotifs && unreadCount > 0 && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleMarkAllRead}
                >
                  <CheckCheck size={13} /> Mark all read
                </button>
              )}
            </div>

            <div className="notif-popover-body">
              {loading ? (
                <p className="notif-popover-empty">Loading...</p>
              ) : items.length === 0 ? (
                <p className="notif-popover-empty">You are all caught up.</p>
              ) : (
                items.map((n) => (
                  <button
                    key={n._id}
                    type="button"
                    className={`notif-popover-item ${n.isRead ? 'notif-popover-read' : ''}`}
                    onClick={() => handleNotificationClick(n)}
                  >
                    <div className="notif-popover-item-top">
                      <strong>{n.title}</strong>
                      <StatusBadge
                        label={n.type}
                        variant={
                          n.type.includes('OVERDUE') || n.type.includes('DELAYED')
                            ? 'badge-hot'
                            : 'badge-new'
                        }
                      />
                    </div>
                    <p>{n.message}</p>
                    <span>{formatDateTime(n.createdAt)}</span>
                  </button>
                ))
              )}
            </div>
          </div>,
          document.body
        )}
    </header>
  );
}
