import { api } from './api';

export const userService = {
  list: (params) => api.get('/api/users', { size: 100, ...params }),
  getById: (id) => api.get(`/api/users/${id}`),
  create: (body) => api.post('/api/users', body),
  update: (id, body) => api.put(`/api/users/${id}`, body),
  addToOrganization: (userId, organizationId, role) =>
    api.post(`/api/users/${userId}/organizations`, {
      organizationId,
      ...(role ? { role } : {}),
    }),
  updateOrganizationRole: (userId, organizationId, role) =>
    api.put(`/api/users/${userId}/organizations/${organizationId}/role`, { role }),
  delete: (id) => api.delete(`/api/users/${id}`),
};
