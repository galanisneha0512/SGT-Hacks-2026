import { apiRequest } from './api.js';
import { buildQuery } from '../utils/constants.js';

export const notificationService = {
  my: (params) => apiRequest(`/notifications/my${buildQuery(params)}`),
  unreadCount: () => apiRequest('/notifications/unread-count'),
  markRead: (notificationId) =>
    apiRequest(`/notifications/${notificationId}/read`, { method: 'PATCH' }),
  markAllRead: () => apiRequest('/notifications/read-all', { method: 'PATCH' }),
};
