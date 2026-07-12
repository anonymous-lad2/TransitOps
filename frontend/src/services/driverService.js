import { api } from './api';

export const driverService = {
  list: (organizationId, params = {}) =>
    api.get('/api/drivers', { organizationId, size: 100, ...params }),
  getById: (id, organizationId) =>
    api.get(`/api/drivers/${id}`, { organizationId }),
  create: (body) => api.post('/api/drivers', body),
  update: (id, body) => api.put(`/api/drivers/${id}`, body),
  delete: (id, organizationId) =>
    api.delete(`/api/drivers/${id}`, { organizationId }),
};
