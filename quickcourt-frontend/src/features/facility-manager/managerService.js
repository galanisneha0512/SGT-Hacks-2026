import { apiRequest } from '../../services/api.js';
import { buildQuery } from '../../utils/constants.js';

export const managerService = {
  facilities: (ownerId) => apiRequest(`/facilities/owner/${ownerId}`),
  createFacility: (data) =>
    apiRequest('/facilities', {
      method: 'POST',
      body: data,
    }),
  updateFacility: (facilityId, data) =>
    apiRequest(`/facilities/${facilityId}`, {
      method: 'PUT',
      body: data,
    }),
  deleteFacility: (facilityId, ownerId) =>
    apiRequest(`/facilities/${facilityId}${buildQuery({ ownerId })}`, {
      method: 'DELETE',
    }),

  // Facility images (matches facility_images table when backend endpoints are enabled)
  facilityImages: (facilityId) => apiRequest(`/facilities/${facilityId}/images`),
  addFacilityImage: (facilityId, payload) =>
    apiRequest(`/facilities/${facilityId}/images`, {
      method: 'POST',
      body: payload,
    }),
  deleteFacilityImage: (facilityId, imageId) =>
    apiRequest(`/facilities/${facilityId}/images/${imageId}`, {
      method: 'DELETE',
    }),

  // Courts
  courts: (facilityId) => apiRequest(`/facilities/${facilityId}/courts`),
  createCourt: (facilityId, data) =>
    apiRequest(`/facilities/${facilityId}/courts`, {
      method: 'POST',
      body: data,
    }),
  updateCourt: (courtId, data) =>
    apiRequest(`/courts/${courtId}`, {
      method: 'PUT',
      body: data,
    }),
  deleteCourt: (courtId, ownerId) =>
    apiRequest(`/courts/${courtId}${buildQuery({ ownerId })}`, {
      method: 'DELETE',
    }),

  // Weekly hours
  getCourtHours: (courtId) => apiRequest(`/courts/${courtId}/hours`),
  saveCourtHours: (courtId, data) =>
    apiRequest(`/courts/${courtId}/hours`, {
      method: 'PUT',
      body: data,
    }),

  // Maintenance blocks
  getBlocks: (courtId, params) =>
    apiRequest(`/courts/${courtId}/blocks${buildQuery(params)}`),
  createBlock: (courtId, data) =>
    apiRequest(`/courts/${courtId}/blocks`, {
      method: 'POST',
      body: data,
    }),
  deleteBlock: (courtId, blockId, ownerId) =>
    apiRequest(`/courts/${courtId}/blocks/${blockId}${buildQuery({ ownerId })}`, {
      method: 'DELETE',
    }),

  // Bookings & analytics for owner's facilities
  bookings: (params) => apiRequest(`/bookings/owner${buildQuery(params)}`),
  analytics: () => apiRequest('/owner/analytics'),
  enquiries: () => apiRequest('/enquiries/owner'),
  respondEnquiry: (enquiryId, payload) =>
    apiRequest(`/enquiries/${enquiryId}/respond`, {
      method: 'PATCH',
      body: payload,
    }),
};
