package com.quickcourt.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class CourtBlock {
    private Long blockId;
    private Long courtId;
    private LocalDateTime startTime;
    private LocalDateTime endTime;
    private String reason;
    private Long createdBy;
    private boolean active;
    private LocalDateTime createdAt;
}