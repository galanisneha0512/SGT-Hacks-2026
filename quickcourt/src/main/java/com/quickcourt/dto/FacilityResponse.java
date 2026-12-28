package com.quickcourt.dto;

import com.quickcourt.model.Facility;
import com.quickcourt.model.FacilityStatus;
import com.quickcourt.model.SportInfo;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record FacilityResponse(
        Long facilityId,
        Long ownerId,
        String facilityName,
        String description,
        String address,
        String city,
        String state,
        String pincode,
        BigDecimal latitude,
        BigDecimal longitude,
        String contactPhone,
        FacilityStatus approvalStatus,
        String rejectionReason,
        Long approvedBy,
        LocalDateTime approvedAt,
        List<SportInfo> sports,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
    public static FacilityResponse from(Facility f) {
        return new FacilityResponse(
                f.getFacilityId(),
                f.getOwnerId(),
                f.getFacilityName(),
                f.getDescription(),
                f.getAddress(),
                f.getCity(),
                f.getState(),
                f.getPincode(),
                f.getLatitude(),
                f.getLongitude(),
                f.getContactPhone(),
                f.getApprovalStatus(),
                f.getRejectionReason(),
                f.getApprovedBy(),
                f.getApprovedAt(),
                f.getSports(),
                f.getCreatedAt(),
                f.getUpdatedAt()
        );
    }
}
