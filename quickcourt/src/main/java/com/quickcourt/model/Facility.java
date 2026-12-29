package com.quickcourt.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class Facility {

    private Long facilityId;
    private Long ownerId;
    private String facilityName;
    private String description;
    private String address;
    private String city;
    private String state;
    private String pincode;
    private BigDecimal latitude;
    private BigDecimal longitude;
    private String contactPhone;
    private FacilityStatus approvalStatus;
    private String rejectionReason;
    private Long approvedBy;
    private LocalDateTime approvedAt;
    private boolean active;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private List<SportInfo> sports = new ArrayList<>();
    private BigDecimal startingPrice;
    private Double averageRating;
    private Long reviewCount;
    private String coverImageUrl;
}
