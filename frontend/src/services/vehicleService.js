import { api } from './api';

export const vehicleService = {
  list: (organizationId, params = {}) =>
    api.get('/api/vehicles', { organizationId, size: 100, ...params }),
  getById: (id, organizationId) =>
    api.get(`/api/vehicles/${id}`, { organizationId }),
  create: (body) =>
    api.post('/api/vehicles', body),
  update: (id, body) =>
    api.put(`/api/vehicles/${id}`, body),
  delete: (id, organizationId) =>
    api.delete(`/api/vehicles/${id}`, { organizationId }),
};
