import { apiRequest } from '../../services/api.js';
import { buildQuery } from '../../utils/constants.js';

export const facilityService = {
  list: (params) => apiRequest(`/facilities${buildQuery(params)}`),
  get: (facilityId) => apiRequest(`/facilities/${facilityId}`),
  sports: () => apiRequest('/sports'),
  courts: (facilityId) => apiRequest(`/facilities/${facilityId}/courts`),
  court: (courtId) => apiRequest(`/courts/${courtId}`),
  courtHours: (courtId) => apiRequest(`/courts/${courtId}/hours`),
  availability: (courtId, date) =>
    apiRequest(`/courts/${courtId}/availability${buildQuery({ date })}`),
};
