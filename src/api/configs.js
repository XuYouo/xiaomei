import apiClient from './client';

export async function getProviderConfig(provider = 'openai') {
  const { data } = await apiClient.get('/configs/provider', { params: { provider } });
  return data;
}

export async function saveProviderConfig(payload) {
  const { data } = await apiClient.put('/configs/provider', payload);
  return data;
}

export async function testProviderConfig(payload) {
  const { data } = await apiClient.post('/configs/provider/test', payload);
  return data;
}
