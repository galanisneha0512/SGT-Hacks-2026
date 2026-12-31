package com.quickcourt.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDateTime;

@Data
public class CreateBookingRequest {

    @NotNull(message = "Court ID is required")
    private Long courtId;

    @NotNull(message = "Start time is required")
    private LocalDateTime startTime;

    @NotNull(message = "End time is required")
    private LocalDateTime endTime;

    /**
     * When true, allows 15-minute aligned custom start/end times (min 30 min)
     * with pro-rated pricing instead of strict fixed-slot boundaries.
     */
    private boolean flexible;
}
