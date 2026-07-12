import { api } from './api';

export const authService = {
  login: (email, password) =>
    api.post('/api/auth/login', { email, password }),

  register: ({ firstName, lastName, email, password }) =>
    api.post('/api/auth/register', {
      firstName,
      lastName: lastName || '-',
      email,
      password,
    }),
};
