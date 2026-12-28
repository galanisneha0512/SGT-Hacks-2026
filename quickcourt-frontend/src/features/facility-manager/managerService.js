import { apiRequest } from "../../services/api.js";

export const managerService = {
  facilities: (ownerId) => apiRequest(`/facilities/owner/${ownerId}`),
  createFacility: (data) =>
    apiRequest("/facilities", {
      method: "POST",
      body: data,
    }),
  updateFacility: (facilityId, data) =>
    apiRequest(`/facilities/${facilityId}`, {
      method: "PUT",
      body: data,
    }),
  deleteFacility: (facilityId, ownerId) =>
    apiRequest(
      `/facilities/${facilityId}?ownerId=${encodeURIComponent(ownerId)}`,
      {
        method: "DELETE",
      },
    ),
};
