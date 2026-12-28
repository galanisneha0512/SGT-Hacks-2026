package com.quickcourt.dto;

import com.quickcourt.model.Payment;
import com.quickcourt.model.PaymentMethod;
import com.quickcourt.model.PaymentRecordStatus;
import com.quickcourt.model.PaymentType;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PaymentResponse(
        Long paymentId,
        Long bookingId,
        String transactionReference,
        PaymentType paymentType,
        PaymentMethod paymentMethod,
        BigDecimal amount,
        PaymentRecordStatus paymentStatus,
        String paymentProvider,
        LocalDateTime paidAt,
        LocalDateTime createdAt
) {
    public static PaymentResponse from(Payment p) {
        return new PaymentResponse(
                p.getPaymentId(),
                p.getBookingId(),
                p.getTransactionReference(),
                p.getPaymentType(),
                p.getPaymentMethod(),
                p.getAmount(),
                p.getPaymentStatus(),
                p.getPaymentProvider(),
                p.getPaidAt(),
                p.getCreatedAt()
        );
    }
}
