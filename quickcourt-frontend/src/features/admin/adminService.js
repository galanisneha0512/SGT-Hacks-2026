import { apiRequest } from "../../services/api.js";

export const adminService = {
  facilities: ({ status = "", page = 0, size = 10 } = {}) => {
    const params = new URLSearchParams({
      page: String(page),
      size: String(size),
    });
    if (status) params.set("status", status);
    return apiRequest(`/admin/facilities?${params.toString()}`);
  },
  reviewFacility: (facilityId, { adminId, approvalStatus, rejectionReason }) =>
    apiRequest(`/admin/facilities/${facilityId}/status`, {
      method: "PATCH",
      body: {
        adminId,
        approvalStatus,
        ...(rejectionReason ? { rejectionReason } : {}),
      },
    }),
};
