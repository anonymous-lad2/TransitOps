import { api } from './api';

export const userService = {
  list: (params) => api.get('/api/users', params),
  getById: (id) => api.get(`/api/users/${id}`),
  create: (body) => api.post('/api/users', body),
  update: (id, body) => api.put(`/api/users/${id}`, body),
  addToOrganization: (userId, organizationId) => 
    api.post(`/api/users/${userId}/organizations`, { organizationId }),
  delete: (id) => api.delete(`/api/users/${id}`),
};
