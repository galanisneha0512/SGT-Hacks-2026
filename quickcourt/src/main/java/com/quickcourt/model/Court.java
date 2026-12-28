package com.quickcourt.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.LocalTime;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class Court {
    private Long courtId;
    private Long facilityId;
    private String courtName;
    private BigDecimal pricePerSlot;
    private Integer slotDurationMinutes;
    private LocalTime opensAt;
    private LocalTime closesAt;
    private boolean active;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}