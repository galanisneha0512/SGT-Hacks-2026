package com.quickcourt.dto;

import com.quickcourt.model.Booking;
import com.quickcourt.model.BookingStatus;
import com.quickcourt.model.PaymentStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record BookingResponse(
        Long bookingId,
        String bookingReference,
        Long userId,
        String userName,
        Long facilityId,
        String facilityName,
        Long courtId,
        String courtName,
        LocalDateTime startTime,
        LocalDateTime endTime,
        Integer slotDurationMinutes,
        BigDecimal baseAmount,
        BigDecimal discountAmount,
        BigDecimal finalAmount,
        BookingStatus bookingStatus,
        PaymentStatus paymentStatus,
        String cancellationReason,
        LocalDateTime cancelledAt,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
    public static BookingResponse from(Booking b) {
        return new BookingResponse(
                b.getBookingId(),
                b.getBookingReference(),
                b.getUserId(),
                b.getUserName(),
                b.getFacilityId(),
                b.getFacilityName(),
                b.getCourtId(),
                b.getCourtName(),
                b.getStartTime(),
                b.getEndTime(),
                b.getSlotDurationMinutes(),
                b.getBaseAmount(),
                b.getDiscountAmount(),
                b.getFinalAmount(),
                b.getBookingStatus(),
                b.getPaymentStatus(),
                b.getCancellationReason(),
                b.getCancelledAt(),
                b.getCreatedAt(),
                b.getUpdatedAt()
        );
    }
}
