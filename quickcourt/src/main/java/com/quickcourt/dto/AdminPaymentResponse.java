package com.quickcourt.dto;

import com.quickcourt.model.PaymentMethod;
import com.quickcourt.model.PaymentRecordStatus;
import com.quickcourt.model.PaymentType;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record AdminPaymentResponse(
        Long paymentId,
        Long bookingId,
        String bookingReference,
        String userName,
        String userEmail,
        String facilityName,
        String courtName,
        String transactionReference,
        PaymentType paymentType,
        PaymentMethod paymentMethod,
        BigDecimal amount,
        PaymentRecordStatus paymentStatus,
        String paymentProvider,
        LocalDateTime paidAt,
        LocalDateTime createdAt
) {}
