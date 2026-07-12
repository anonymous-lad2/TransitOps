import { api } from './api';

export const maintenanceLogService = {
  list: (organizationId, params = {}) =>
    api.get('/api/maintenance-logs', { organizationId, size: 100, ...params }),
  create: (body) => api.post('/api/maintenance-logs', body),
  update: (id, body) => api.put(`/api/maintenance-logs/${id}`, body),
  delete: (id, organizationId) =>
    api.delete(`/api/maintenance-logs/${id}`, { organizationId }),
};
