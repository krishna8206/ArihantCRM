import { useCallback, useEffect, useMemo, useState } from 'react';
import { NotificationContext } from './notificationContextInstance';
import { useAuth } from '../hooks/useAuth';
import { MODULES, PERMISSIONS } from '../config/constants';
import { listNotifications } from '../services/notificationService';

export function NotificationProvider({ children }) {
  const { isAuthenticated, can } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshUnreadCount = useCallback(async () => {
    if (!isAuthenticated || !can(MODULES.NOTIFICATIONS, PERMISSIONS.VIEW)) {
      setUnreadCount(0);
      return;
    }
    try {
      const res = await listNotifications({ limit: 1, isRead: false });
      setUnreadCount(res.data?.unreadCount || 0);
    } catch {
      // Ignore transient polling errors
    }
  }, [isAuthenticated, can]);

  useEffect(() => {
    refreshUnreadCount();
    if (!isAuthenticated) return undefined;
    const timer = setInterval(refreshUnreadCount, 60000);
    return () => clearInterval(timer);
  }, [isAuthenticated, refreshUnreadCount]);

  const value = useMemo(
    () => ({
      unreadCount,
      refreshUnreadCount,
    }),
    [unreadCount, refreshUnreadCount]
  );

  return (
    <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>
  );
}
