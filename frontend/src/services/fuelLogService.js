import { api } from './api';

export const fuelLogService = {
  list: (organizationId, params = {}) =>
    api.get('/api/fuel-logs', { organizationId, size: 100, ...params }),
  create: (body) => api.post('/api/fuel-logs', body),
  update: (id, body) => api.put(`/api/fuel-logs/${id}`, body),
  delete: (id, organizationId) =>
    api.delete(`/api/fuel-logs/${id}`, { organizationId }),
};
