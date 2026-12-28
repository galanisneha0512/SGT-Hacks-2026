package com.quickcourt.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalTime;

@Data
public class CourtHourRequest {

    @NotNull(message = "Day of week is required (1=Monday .. 7=Sunday)")
    @Min(value = 1, message = "dayOfWeek must be between 1 and 7")
    @Max(value = 7, message = "dayOfWeek must be between 1 and 7")
    private Integer dayOfWeek;

    private LocalTime opensAt;
    private LocalTime closesAt;
    private boolean closed;
}