package com.quickcourt.controller;

import com.quickcourt.dto.CreateFacilityRequest;
import com.quickcourt.dto.FacilityResponse;
import com.quickcourt.dto.FacilitySummaryResponse;
import com.quickcourt.dto.PagedResponse;
import com.quickcourt.dto.UpdateFacilityRequest;
import com.quickcourt.service.FacilityService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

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
            @Valid @RequestBody CreateFacilityRequest request
    ) {
        FacilityResponse response = facilityService.createFacility(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public ResponseEntity<PagedResponse<FacilitySummaryResponse>> discoverFacilities(
            @RequestParam(required = false) String query,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String sport,
            @RequestParam(required = false) Long sportId,
            @RequestParam(required = false) java.math.BigDecimal minPrice,
            @RequestParam(required = false) java.math.BigDecimal maxPrice,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return ResponseEntity.ok(
                facilityService.discoverFacilities(query, city, sport, sportId, minPrice, maxPrice, page, size)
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
            @PathVariable Long ownerId
    ) {
        return ResponseEntity.ok(facilityService.getFacilitiesByOwner(ownerId));
    }

    @PutMapping("/{facilityId}")
    public ResponseEntity<FacilityResponse> updateFacility(
            @PathVariable Long facilityId,
            @Valid @RequestBody UpdateFacilityRequest request
    ) {
        return ResponseEntity.ok(facilityService.updateFacility(facilityId, request));
    }

    // TODO: Replace ownerId query param with authenticated principal once JWT/RBAC is added
    @DeleteMapping("/{facilityId}")
    public ResponseEntity<Map<String, String>> deleteFacility(
            @PathVariable Long facilityId,
            @RequestParam Long ownerId
    ) {
        facilityService.deleteFacility(facilityId, ownerId);
        return ResponseEntity.ok(Map.of("message", "Facility deleted successfully"));
    }
}
