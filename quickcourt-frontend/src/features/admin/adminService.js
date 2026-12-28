import { apiRequest } from '../../services/api.js';
import { buildQuery } from '../../utils/constants.js';

export const adminService = {
  analytics: () => apiRequest('/admin/analytics'),

  facilities: ({ status = '', page = 0, size = 10 } = {}) =>
    apiRequest(`/admin/facilities${buildQuery({ status, page, size })}`),

  reviewFacility: (facilityId, { adminId, approvalStatus, rejectionReason }) =>
    apiRequest(`/admin/facilities/${facilityId}/status`, {
      method: 'PATCH',
      body: {
        adminId,
        approvalStatus,
        ...(rejectionReason ? { rejectionReason } : {}),
      },
    }),

  bookings: ({ status = '', page = 0, size = 10 } = {}) =>
    apiRequest(`/admin/bookings${buildQuery({ status, page, size })}`),

  users: ({ role = '', active = '', query = '', page = 0, size = 10 } = {}) =>
    apiRequest(`/admin/users${buildQuery({ role, active, query, page, size })}`),

  setUserStatus: (userId, active) =>
    apiRequest(`/admin/users/${userId}/status`, {
      method: 'PATCH',
      body: { active },
    }),

  payments: ({ status = '', method = '', page = 0, size = 10 } = {}) =>
    apiRequest(`/admin/payments${buildQuery({ status, method, page, size })}`),
};
