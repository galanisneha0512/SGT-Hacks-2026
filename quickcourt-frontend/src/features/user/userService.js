import { apiRequest } from '../../services/api.js';
import { buildQuery } from '../../utils/constants.js';

export const userService = {
  profile: () => apiRequest('/users/me'),
  updateProfile: (data) => apiRequest('/users/me', { method: 'PUT', body: data }),
  players: (params) => apiRequest(`/users/players${buildQuery(params)}`),
  facilities: (params) => apiRequest(`/facilities${buildQuery(params)}`),
  bookings: () => apiRequest('/bookings/my'),
  matches: () => apiRequest('/matches/my'),
  notifications: () => apiRequest('/notifications/my'),
};
