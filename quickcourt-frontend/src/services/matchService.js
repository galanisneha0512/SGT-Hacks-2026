import { apiRequest } from './api.js';
import { buildQuery } from '../utils/constants.js';

export const matchService = {
  list: (params) => apiRequest(`/matches${buildQuery(params)}`),
  my: () => apiRequest('/matches/my'),
  get: (matchId) => apiRequest(`/matches/${matchId}`),
  create: (payload) =>
    apiRequest('/matches', {
      method: 'POST',
      body: payload,
    }),
  join: (matchId) => apiRequest(`/matches/${matchId}/join`, { method: 'POST' }),
  leave: (matchId) => apiRequest(`/matches/${matchId}/leave`, { method: 'POST' }),
  cancel: (matchId) => apiRequest(`/matches/${matchId}/cancel`, { method: 'PATCH' }),
  invite: (matchId, payload) =>
    apiRequest(`/matches/${matchId}/invite`, {
      method: 'POST',
      body: payload,
    }),
  declineInvite: (matchId) =>
    apiRequest(`/matches/${matchId}/decline-invite`, { method: 'POST' }),
  participants: (matchId) => apiRequest(`/matches/${matchId}/participants`),
};
