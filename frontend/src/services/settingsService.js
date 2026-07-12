import { api } from './api';

export const settingsService = {
  get: (organizationId) =>
    api.get(`/api/organizations/${organizationId}/settings`),
  update: (organizationId, body) =>
    api.put(`/api/organizations/${organizationId}/settings`, body),
};
