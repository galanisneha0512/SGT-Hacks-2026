import { apiRequest } from './api.js';
import { buildQuery } from '../utils/constants.js';

export const reviewService = {
  byFacility: (facilityId, params) =>
    apiRequest(`/facilities/${facilityId}/reviews${buildQuery(params)}`),
  create: ({ bookingId, rating, reviewText }) =>
    apiRequest('/reviews', {
      method: 'POST',
      body: { bookingId, rating, reviewText },
    }),
};
