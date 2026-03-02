import apiClient from './client';

export async function listProjects() {
  const { data } = await apiClient.get('/projects');
  return data;
}

export async function createProject(payload) {
  const { data } = await apiClient.post('/projects', payload);
  return data;
}

export async function uploadProjectZip(projectId, file) {
  const formData = new FormData();
  formData.append('file', file);

  const { data } = await apiClient.post(`/projects/${projectId}/uploads/zip`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function startProjectJob(projectId, mode = 'full') {
  const { data } = await apiClient.post(`/projects/${projectId}/jobs`, { mode });
  return data;
}

export async function getDashboardMetrics() {
  const { data } = await apiClient.get('/projects/metrics');
  return data;
}
