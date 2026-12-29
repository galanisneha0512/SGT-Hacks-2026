package com.quickcourt.dto;

import com.quickcourt.model.Facility;
import com.quickcourt.model.FacilityStatus;
import com.quickcourt.model.SportInfo;

import java.math.BigDecimal;
import java.util.List;

public record FacilitySummaryResponse(
        Long facilityId,
        String facilityName,
        String city,
        String state,
        String address,
        FacilityStatus approvalStatus,
        List<SportInfo> sports,
        BigDecimal startingPrice,
        Double averageRating,
        Long reviewCount,
        String coverImageUrl
) {
    public static FacilitySummaryResponse from(Facility f) {
        return new FacilitySummaryResponse(
                f.getFacilityId(),
                f.getFacilityName(),
                f.getCity(),
                f.getState(),
                f.getAddress(),
                f.getApprovalStatus(),
                f.getSports(),
                f.getStartingPrice(),
                f.getAverageRating() != null ? f.getAverageRating() : 0.0,
                f.getReviewCount() != null ? f.getReviewCount() : 0L,
                f.getCoverImageUrl()
        );
    }
}
