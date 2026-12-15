import apiClient from './apiClient';

export async function getDashboard() {
  const { data } = await apiClient.get('/dashboard');
  return data.data;
}

export async function getRecentActivity() {
  const { data } = await apiClient.get('/dashboard/recent-activity');
  return data.data;
}
