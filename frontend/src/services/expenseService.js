import { api } from './api';

export const expenseService = {
  list: (organizationId, params = {}) =>
    api.get('/api/expenses', { organizationId, size: 100, ...params }),
  create: (body) => api.post('/api/expenses', body),
  update: (id, body) => api.put(`/api/expenses/${id}`, body),
  delete: (id, organizationId) =>
    api.delete(`/api/expenses/${id}`, { organizationId }),
};
