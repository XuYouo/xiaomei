import apiClient from './client';

export async function getJobStatus(jobId) {
  const { data } = await apiClient.get(`/jobs/${jobId}`);
  return data;
}

export async function getLatestReport(projectId) {
  const { data } = await apiClient.get(`/projects/${projectId}/reports/latest`);
  return data;
}

export function getReportExportUrl(projectId, reportId, format) {
  return `${import.meta.env.VITE_API_BASE_URL || '/api'}/projects/${projectId}/reports/${reportId}/export.${format}`;
}
