package com.quickcourt.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
public class CreateFacilityRequest {

    // TODO: Remove from request body once JWT/session authentication is wired in
    @NotNull(message = "Owner ID is required")
    private Long ownerId;

    @NotBlank(message = "Facility name is required")
    @Size(max = 150, message = "Facility name must be at most 150 characters")
    private String facilityName;

    @Size(max = 2000, message = "Description must be at most 2000 characters")
    private String description;

    @NotBlank(message = "Address is required")
    @Size(max = 255, message = "Address must be at most 255 characters")
    private String address;

    @NotBlank(message = "City is required")
    @Size(max = 100, message = "City must be at most 100 characters")
    private String city;

    @NotBlank(message = "State is required")
    @Size(max = 100, message = "State must be at most 100 characters")
    private String state;

    @Size(max = 10, message = "Pincode must be at most 10 characters")
    private String pincode;

    @DecimalMin(value = "-90.0", message = "Latitude must be >= -90")
    @DecimalMax(value = "90.0", message = "Latitude must be <= 90")
    private BigDecimal latitude;

    @DecimalMin(value = "-180.0", message = "Longitude must be >= -180")
    @DecimalMax(value = "180.0", message = "Longitude must be <= 180")
    private BigDecimal longitude;

    @Size(max = 20, message = "Contact phone must be at most 20 characters")
    private String contactPhone;

    @NotEmpty(message = "At least one sport ID is required")
    private List<@NotNull(message = "Sport ID cannot be null") Long> sportIds;

    // true -> PENDING (ready for admin review), false -> DRAFT
    private boolean submitForApproval = true;
}
