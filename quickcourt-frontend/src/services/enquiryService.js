import { apiRequest } from './api.js';

export const enquiryService = {
  create: ({ facilityId, subject, message }) =>
    apiRequest('/enquiries', {
      method: 'POST',
      body: { facilityId, subject, message },
    }),
  my: () => apiRequest('/enquiries/my'),
  owner: () => apiRequest('/enquiries/owner'),
  respond: (enquiryId, { ownerResponse, close = false }) =>
    apiRequest(`/enquiries/${enquiryId}/respond`, {
      method: 'PATCH',
      body: { ownerResponse, close },
    }),
};
