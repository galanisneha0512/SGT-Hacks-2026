package com.quickcourt.dto;

import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class CancelBookingRequest {

    @Size(max = 500, message = "Cancellation reason must be at most 500 characters")
    private String reason;
}
