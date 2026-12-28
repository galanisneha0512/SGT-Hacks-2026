import { apiRequest } from './api.js';
import { buildQuery } from '../utils/constants.js';

export const paymentService = {
  process: (bookingId, payload) =>
    apiRequest(`/bookings/${bookingId}/payments`, {
      method: 'POST',
      body: payload,
    }),
  byBooking: (bookingId) => apiRequest(`/bookings/${bookingId}/payments`),
  adminList: (params) => apiRequest(`/admin/payments${buildQuery(params)}`),
};
