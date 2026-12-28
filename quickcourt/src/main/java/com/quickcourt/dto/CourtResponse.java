package com.quickcourt.dto;

import com.quickcourt.model.Court;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.LocalTime;

public record CourtResponse(
        Long courtId,
        Long facilityId,
        String courtName,
        BigDecimal pricePerSlot,
        Integer slotDurationMinutes,
        LocalTime opensAt,
        LocalTime closesAt,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
    public static CourtResponse from(Court c) {
        return new CourtResponse(
                c.getCourtId(),
                c.getFacilityId(),
                c.getCourtName(),
                c.getPricePerSlot(),
                c.getSlotDurationMinutes(),
                c.getOpensAt(),
                c.getClosesAt(),
                c.getCreatedAt(),
                c.getUpdatedAt()
        );
    }
}