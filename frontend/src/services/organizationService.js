import { api } from './api';

export const organizationService = {
  list: (params) => api.get('/api/organizations', params),
  getById: (id) => api.get(`/api/organizations/${id}`),
  create: (body) => api.post('/api/organizations', body),
  update: (id, body) => api.put(`/api/organizations/${id}`, body),
  delete: (id) => api.delete(`/api/organizations/${id}`),
};
