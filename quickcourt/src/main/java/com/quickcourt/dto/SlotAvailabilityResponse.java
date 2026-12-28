package com.quickcourt.dto;

import com.quickcourt.model.SlotStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record SlotAvailabilityResponse(
        Long courtId,
        String courtName,
        LocalDate date,
        boolean closed,
        Integer slotDurationMinutes,
        List<TimeSlot> slots
) {
    public record TimeSlot(
            LocalDateTime startTime,
            LocalDateTime endTime,
            BigDecimal price,
            SlotStatus status,
            String reason
    ) {}
}