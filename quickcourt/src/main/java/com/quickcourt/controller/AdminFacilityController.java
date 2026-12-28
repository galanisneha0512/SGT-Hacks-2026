package com.quickcourt.controller;

import com.quickcourt.dto.FacilityApprovalRequest;
import com.quickcourt.dto.FacilityResponse;
import com.quickcourt.dto.PagedResponse;
import com.quickcourt.model.FacilityStatus;
import com.quickcourt.security.CustomUserDetails;
import com.quickcourt.service.FacilityService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/facilities")
public class AdminFacilityController {

    private final FacilityService facilityService;

    public AdminFacilityController(FacilityService facilityService) {
        this.facilityService = facilityService;
    }

    @GetMapping
    public ResponseEntity<PagedResponse<FacilityResponse>> listFacilities(
            @RequestParam(required = false) FacilityStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return ResponseEntity.ok(
                facilityService.getFacilitiesForAdmin(status, page, size)
        );
    }

    @PatchMapping("/{facilityId}/status")
    public ResponseEntity<FacilityResponse> reviewFacility(
            @PathVariable Long facilityId,
            @Valid @RequestBody FacilityApprovalRequest request,
            @AuthenticationPrincipal CustomUserDetails admin
    ) {
        request.setAdminId(admin.getUserId());
        return ResponseEntity.ok(facilityService.reviewFacility(facilityId, request));
    }
}
