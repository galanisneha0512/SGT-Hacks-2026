import { apiRequest } from './api.js';
import { buildQuery } from '../utils/constants.js';

export const bookingService = {
  create: (payload) => apiRequest('/bookings', { method: 'POST', body: payload }),
  my: (params) => apiRequest(`/bookings/my${buildQuery(params)}`),
  owner: (params) => apiRequest(`/bookings/owner${buildQuery(params)}`),
  admin: (params) => apiRequest(`/admin/bookings${buildQuery(params)}`),
  get: (bookingId) => apiRequest(`/bookings/${bookingId}`),
  cancel: (bookingId, reason) =>
    apiRequest(`/bookings/${bookingId}/cancel`, {
      method: 'PATCH',
      body: reason ? { reason } : {},
    }),
};
