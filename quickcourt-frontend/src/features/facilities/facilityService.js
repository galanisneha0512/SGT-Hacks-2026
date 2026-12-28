import { apiRequest } from "../../services/api.js";

function toQueryString(params = {}) {
  const clean = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      clean.set(key, String(value).trim());
    }
  });
  const qs = clean.toString();
  return qs ? `?${qs}` : "";
}

export const facilityService = {
  list: (params) => apiRequest(`/facilities${toQueryString(params)}`),
  get: (facilityId) => apiRequest(`/facilities/${facilityId}`),
};
