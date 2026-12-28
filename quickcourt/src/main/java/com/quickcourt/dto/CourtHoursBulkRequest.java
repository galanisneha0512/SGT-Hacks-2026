package com.quickcourt.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.List;

@Data
public class CourtHoursBulkRequest {

    // Optional legacy field; server always uses the authenticated session user
    private Long ownerId;

    @NotEmpty(message = "At least one day schedule is required")
    private List<@Valid CourtHourRequest> hours;
}