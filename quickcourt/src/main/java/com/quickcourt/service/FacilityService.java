package com.quickcourt.service;

import com.quickcourt.dto.CreateFacilityRequest;
import com.quickcourt.dto.FacilityApprovalRequest;
import com.quickcourt.dto.FacilityResponse;
import com.quickcourt.dto.FacilitySummaryResponse;
import com.quickcourt.dto.PagedResponse;
import com.quickcourt.dto.UpdateFacilityRequest;
import com.quickcourt.exception.ForbiddenOperationException;
import com.quickcourt.exception.ResourceNotFoundException;
import com.quickcourt.model.Facility;
import com.quickcourt.model.FacilityStatus;
import com.quickcourt.repository.FacilityRepository;
import com.quickcourt.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Service
public class FacilityService {

    private static final int MAX_PAGE_SIZE = 50;

    private final FacilityRepository facilityRepository;
    private final UserRepository userRepository;

    public FacilityService(
            FacilityRepository facilityRepository,
            UserRepository userRepository
    ) {
        this.facilityRepository = facilityRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public FacilityResponse createFacility(CreateFacilityRequest request) {
        requireOwnerOrAdmin(request.getOwnerId());
        validateCoordinates(request.getLatitude(), request.getLongitude());
        List<Long> sportIds = validateAndDedupeSportIds(request.getSportIds());

        Facility facility = new Facility();
        facility.setOwnerId(request.getOwnerId());
        facility.setFacilityName(request.getFacilityName().trim());
        facility.setDescription(trimToNull(request.getDescription()));
        facility.setAddress(request.getAddress().trim());
        facility.setCity(request.getCity().trim());
        facility.setState(request.getState().trim());
        facility.setPincode(trimToNull(request.getPincode()));
        facility.setLatitude(request.getLatitude());
        facility.setLongitude(request.getLongitude());
        facility.setContactPhone(trimToNull(request.getContactPhone()));
        facility.setApprovalStatus(
                request.isSubmitForApproval() ? FacilityStatus.PENDING : FacilityStatus.DRAFT
        );

        Long facilityId = facilityRepository.save(facility, sportIds);
        return FacilityResponse.from(requireFacility(facilityId));
    }

    @Transactional(readOnly = true)
    public PagedResponse<FacilitySummaryResponse> discoverFacilities(
            String query,
            String city,
            String sport,
            Long sportId,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            int page,
            int size
    ) {
        return discoverFacilities(query, city, sport, sportId, minPrice, maxPrice, null, null, null, page, size);
    }

    @Transactional(readOnly = true)
    public PagedResponse<FacilitySummaryResponse> discoverFacilities(
            String query,
            String city,
            String sport,
            Long sportId,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            Double lat,
            Double lng,
            Double radiusKm,
            int page,
            int size
    ) {
        if (minPrice != null && maxPrice != null && maxPrice.compareTo(minPrice) < 0) {
            throw new IllegalArgumentException("maxPrice must be greater than or equal to minPrice");
        }
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), MAX_PAGE_SIZE);

        if (lat != null && lng != null) {
            // Fetch matching venues and sort accurately by Haversine distance
            List<FacilitySummaryResponse> ranked = facilityRepository
                    .searchApproved(query, city, sport, sportId, minPrice, maxPrice, 0, 200)
                    .stream()
                    .map(f -> {
                        Double dist = (f.getLatitude() != null && f.getLongitude() != null)
                                ? haversineKm(lat, lng, f.getLatitude().doubleValue(), f.getLongitude().doubleValue())
                                : null;
                        return FacilitySummaryResponse.from(f, dist);
                    })
                    .filter(s -> radiusKm == null || (s.distanceKm() != null && s.distanceKm() <= radiusKm))
                    .sorted((a, b) -> {
                        if (a.distanceKm() == null && b.distanceKm() == null) return 0;
                        if (a.distanceKm() == null) return 1;
                        if (b.distanceKm() == null) return -1;
                        return Double.compare(a.distanceKm(), b.distanceKm());
                    })
                    .toList();

            int from = Math.min(safePage * safeSize, ranked.size());
            int to = Math.min(from + safeSize, ranked.size());
            return PagedResponse.of(ranked.subList(from, to), safePage, safeSize, ranked.size());
        }

        List<FacilitySummaryResponse> items = facilityRepository
                .searchApproved(query, city, sport, sportId, minPrice, maxPrice, safePage, safeSize)
                .stream()
                .map(FacilitySummaryResponse::from)
                .toList();

        long totalItems = facilityRepository.countApproved(query, city, sport, sportId, minPrice, maxPrice);
        return PagedResponse.of(items, safePage, safeSize, totalItems);
    }

    private double haversineKm(double lat1, double lng1, double lat2, double lng2) {
        double r = 6371.0;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLng / 2) * Math.sin(dLng / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return Math.round(r * c * 10.0) / 10.0;
    }

    @Transactional(readOnly = true)
    public FacilityResponse getApprovedFacilityById(Long facilityId) {
        Facility facility = requireFacility(facilityId);
        if (facility.getApprovalStatus() != FacilityStatus.APPROVED) {
            throw new ResourceNotFoundException("Facility not found");
        }
        return FacilityResponse.from(facility);
    }

    @Transactional(readOnly = true)
    public List<FacilityResponse> getFacilitiesByOwner(Long ownerId) {
        requireOwnerOrAdmin(ownerId);
        return facilityRepository.findByOwnerId(ownerId)
                .stream()
                .map(FacilityResponse::from)
                .toList();
    }

    @Transactional
    public FacilityResponse updateFacility(Long facilityId, UpdateFacilityRequest request) {
        Facility existing = requireFacility(facilityId);
        if (!existing.getOwnerId().equals(request.getOwnerId())) {
            throw new ForbiddenOperationException("You can only edit your own facilities");
        }

        validateCoordinates(request.getLatitude(), request.getLongitude());
        List<Long> sportIds = validateAndDedupeSportIds(request.getSportIds());

        existing.setFacilityName(request.getFacilityName().trim());
        existing.setDescription(trimToNull(request.getDescription()));
        existing.setAddress(request.getAddress().trim());
        existing.setCity(request.getCity().trim());
        existing.setState(request.getState().trim());
        existing.setPincode(trimToNull(request.getPincode()));
        existing.setLatitude(request.getLatitude());
        existing.setLongitude(request.getLongitude());
        existing.setContactPhone(trimToNull(request.getContactPhone()));

        // Editing a rejected facility resubmits it for admin review
        if (existing.getApprovalStatus() == FacilityStatus.REJECTED) {
            existing.setApprovalStatus(FacilityStatus.PENDING);
            existing.setRejectionReason(null);
        }

        facilityRepository.update(existing, sportIds);
        return FacilityResponse.from(requireFacility(facilityId));
    }

    @Transactional
    public void deleteFacility(Long facilityId, Long ownerId) {
        Facility existing = requireFacility(facilityId);
        if (!existing.getOwnerId().equals(ownerId)) {
            throw new ForbiddenOperationException("You can only delete your own facilities");
        }
        facilityRepository.softDelete(facilityId);
    }

    @Transactional(readOnly = true)
    public PagedResponse<FacilityResponse> getFacilitiesForAdmin(
            FacilityStatus status,
            int page,
            int size
    ) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), MAX_PAGE_SIZE);

        List<FacilityResponse> items = facilityRepository
                .findByStatus(status, safePage, safeSize)
                .stream()
                .map(FacilityResponse::from)
                .toList();

        long totalItems = facilityRepository.countByStatus(status);
        return PagedResponse.of(items, safePage, safeSize, totalItems);
    }

    @Transactional
    public FacilityResponse reviewFacility(Long facilityId, FacilityApprovalRequest request) {
        requireAdmin(request.getAdminId());
        requireFacility(facilityId);

        FacilityStatus targetStatus = request.getApprovalStatus();
        if (targetStatus != FacilityStatus.APPROVED
                && targetStatus != FacilityStatus.REJECTED
                && targetStatus != FacilityStatus.INACTIVE) {
            throw new IllegalArgumentException(
                    "Approval status must be APPROVED, REJECTED, or INACTIVE"
            );
        }

        String rejectionReason = trimToNull(request.getRejectionReason());
        if (targetStatus == FacilityStatus.REJECTED && rejectionReason == null) {
            throw new IllegalArgumentException("Rejection reason is required when rejecting a facility");
        }
        if (targetStatus == FacilityStatus.APPROVED) {
            rejectionReason = null;
        }

        facilityRepository.updateApprovalStatus(
                facilityId,
                targetStatus,
                rejectionReason,
                request.getAdminId()
        );
        return FacilityResponse.from(requireFacility(facilityId));
    }

    private Facility requireFacility(Long facilityId) {
        return facilityRepository.findById(facilityId)
                .orElseThrow(() -> new ResourceNotFoundException("Facility not found with ID: " + facilityId));
    }

    private void requireOwnerOrAdmin(Long userId) {
        String role = userRepository.findRoleById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found or inactive with ID: " + userId));

        if (!"OWNER".equalsIgnoreCase(role) && !"ADMIN".equalsIgnoreCase(role)) {
            throw new ForbiddenOperationException("Only Facility Owners or Admins can manage facilities");
        }
    }

    private void requireAdmin(Long userId) {
        String role = userRepository.findRoleById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Admin user not found or inactive with ID: " + userId));

        if (!"ADMIN".equalsIgnoreCase(role)) {
            throw new ForbiddenOperationException("Only Admins can review facilities");
        }
    }

    private List<Long> validateAndDedupeSportIds(List<Long> rawSportIds) {
        List<Long> sportIds = List.copyOf(new LinkedHashSet<>(rawSportIds));
        Set<Long> found = facilityRepository.findActiveSportIds(sportIds);

        List<Long> missing = sportIds.stream()
                .filter(id -> !found.contains(id))
                .toList();

        if (!missing.isEmpty()) {
            throw new IllegalArgumentException("Invalid or inactive sport IDs: " + missing);
        }
        return sportIds;
    }

    private void validateCoordinates(BigDecimal latitude, BigDecimal longitude) {
        if ((latitude == null) != (longitude == null)) {
            throw new IllegalArgumentException("Both latitude and longitude must be provided together");
        }
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
