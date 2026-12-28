package com.quickcourt.dto;

import com.quickcourt.model.CourtBlock;

import java.time.LocalDateTime;

public record CourtBlockResponse(
        Long blockId,
        Long courtId,
        LocalDateTime startTime,
        LocalDateTime endTime,
        String reason,
        Long createdBy,
        LocalDateTime createdAt
) {
    public static CourtBlockResponse from(CourtBlock b) {
        return new CourtBlockResponse(
                b.getBlockId(),
                b.getCourtId(),
                b.getStartTime(),
                b.getEndTime(),
                b.getReason(),
                b.getCreatedBy(),
                b.getCreatedAt()
        );
    }
}