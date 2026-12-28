package com.quickcourt.dto;

import com.quickcourt.model.FacilityStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class FacilityApprovalRequest {

    // TODO: Remove from request body once JWT/session authentication is wired in
    @NotNull(message = "Admin ID is required")
    private Long adminId;

    @NotNull(message = "Approval status is required")
    private FacilityStatus approvalStatus;

    @Size(max = 500, message = "Rejection reason must be at most 500 characters")
    private String rejectionReason;
}
