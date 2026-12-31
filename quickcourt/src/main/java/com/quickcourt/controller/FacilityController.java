package com.quickcourt.controller;

import com.quickcourt.dto.CreateFacilityRequest;
import com.quickcourt.dto.FacilityResponse;
import com.quickcourt.dto.FacilitySummaryResponse;
import com.quickcourt.dto.PagedResponse;
import com.quickcourt.dto.UpdateFacilityRequest;
import com.quickcourt.exception.ForbiddenOperationException;
import com.quickcourt.security.CustomUserDetails;
import com.quickcourt.service.FacilityService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/facilities")
public class FacilityController {

    private final FacilityService facilityService;

    public FacilityController(FacilityService facilityService) {
        this.facilityService = facilityService;
    }

    @PostMapping
    public ResponseEntity<FacilityResponse> createFacility(
            @Valid @RequestBody CreateFacilityRequest request,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        request.setOwnerId(user.getUserId());
        FacilityResponse response = facilityService.createFacility(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public ResponseEntity<PagedResponse<FacilitySummaryResponse>> discoverFacilities(
            @RequestParam(required = false) String query,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String sport,
            @RequestParam(required = false) Long sportId,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) Double lat,
            @RequestParam(required = false) Double lng,
            @RequestParam(required = false) Double radiusKm,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return ResponseEntity.ok(
                facilityService.discoverFacilities(
                        query, city, sport, sportId, minPrice, maxPrice, lat, lng, radiusKm, page, size
                )
        );
    }

    @GetMapping("/{facilityId}")
    public ResponseEntity<FacilityResponse> getFacilityById(
            @PathVariable Long facilityId
    ) {
        return ResponseEntity.ok(facilityService.getApprovedFacilityById(facilityId));
    }

    @GetMapping("/owner/{ownerId}")
    public ResponseEntity<List<FacilityResponse>> getOwnerFacilities(
            @PathVariable Long ownerId,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        boolean isAdmin = "ADMIN".equalsIgnoreCase(user.getRole());
        if (!isAdmin && !user.getUserId().equals(ownerId)) {
            throw new ForbiddenOperationException("You can only view your own facilities");
        }
        return ResponseEntity.ok(facilityService.getFacilitiesByOwner(ownerId));
    }

    @PutMapping("/{facilityId}")
    public ResponseEntity<FacilityResponse> updateFacility(
            @PathVariable Long facilityId,
            @Valid @RequestBody UpdateFacilityRequest request,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        request.setOwnerId(user.getUserId());
        return ResponseEntity.ok(facilityService.updateFacility(facilityId, request));
    }

    @DeleteMapping("/{facilityId}")
    public ResponseEntity<Map<String, String>> deleteFacility(
            @PathVariable Long facilityId,
            @RequestParam(required = false) Long ownerId,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        facilityService.deleteFacility(facilityId, user.getUserId());
        return ResponseEntity.ok(Map.of("message", "Facility deleted successfully"));
    }
}
