package com.quickcourt.dto;

import com.quickcourt.model.CourtHour;

import java.time.LocalTime;

public record CourtHourResponse(
        Long courtHoursId,
        Long courtId,
        Integer dayOfWeek,
        LocalTime opensAt,
        LocalTime closesAt,
        boolean closed
) {
    public static CourtHourResponse from(CourtHour h) {
        return new CourtHourResponse(
                h.getCourtHoursId(),
                h.getCourtId(),
                h.getDayOfWeek(),
                h.getOpensAt(),
                h.getClosesAt(),
                h.isClosed()
        );
    }
}