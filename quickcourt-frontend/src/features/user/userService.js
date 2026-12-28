import { apiRequest } from '../../services/api.js';
import { buildQuery } from '../../utils/constants.js';

export const userService = {
  profile: () => apiRequest('/users/me'),
  updateProfile: (data) =>
    apiRequest('/users/me', {
      method: 'PUT',
      body: data,
    }),
  facilities: (params) => apiRequest(`/facilities${buildQuery(params)}`),
  bookings: (params) => apiRequest(`/bookings/my${buildQuery(params)}`),
  matches: (params) => apiRequest(`/matches${buildQuery(params)}`),
  myMatches: () => apiRequest('/matches/my'),
  enquiries: () => apiRequest('/enquiries/my'),
  notifications: (params) => apiRequest(`/notifications/my${buildQuery(params)}`),
};
