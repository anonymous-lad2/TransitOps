import { api } from './api';

export const tripService = {
  list: (organizationId, params = {}) =>
    api.get('/api/trips', { organizationId, size: 100, ...params }),
  getById: (id, organizationId) =>
    api.get(`/api/trips/${id}`, { organizationId }),
  create: (body) => api.post('/api/trips', body),
  update: (id, body) => api.put(`/api/trips/${id}`, body),
  delete: (id, organizationId) =>
    api.delete(`/api/trips/${id}`, { organizationId }),
};
