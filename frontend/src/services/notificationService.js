import apiClient from './apiClient';

export async function listNotifications(params = {}) {
  const { data } = await apiClient.get('/notifications', { params });
  return data;
}

export async function markNotificationRead(notificationId) {
  const { data } = await apiClient.patch(`/notifications/${notificationId}/read`);
  return data.data;
}

export async function markAllNotificationsRead() {
  const { data } = await apiClient.patch('/notifications/read-all');
  return data.data;
}
