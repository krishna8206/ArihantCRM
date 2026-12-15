import apiClient from './apiClient';

export async function fetchReport(type, params = {}) {
  const isBlob = params.format === 'excel' || params.format === 'pdf';
  const response = await apiClient.get(`/reports/${type}`, {
    params,
    responseType: isBlob ? 'blob' : 'json',
  });
  return isBlob ? response.data : response.data.data;
}
