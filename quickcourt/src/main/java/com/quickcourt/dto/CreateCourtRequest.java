package com.quickcourt.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalTime;

@Data
public class CreateCourtRequest {

    // TODO: Remove once JWT/session authentication is wired in
    @NotNull(message = "Owner ID is required")
    private Long ownerId;

    @NotBlank(message = "Court name is required")
    @Size(max = 100, message = "Court name must be at most 100 characters")
    private String courtName;

    @NotNull(message = "Price per slot is required")
    @DecimalMin(value = "0.0", inclusive = true, message = "Price cannot be negative")
    private BigDecimal pricePerSlot;

    @NotNull(message = "Slot duration is required")
    @Min(value = 15, message = "Slot duration must be at least 15 minutes")
    private Integer slotDurationMinutes = 60;

    @NotNull(message = "Opening time is required")
    private LocalTime opensAt;

    @NotNull(message = "Closing time is required")
    private LocalTime closesAt;
}