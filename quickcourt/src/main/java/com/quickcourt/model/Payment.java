package com.quickcourt.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class Payment {

    private Long paymentId;
    private Long bookingId;
    private String transactionReference;
    private PaymentType paymentType;
    private PaymentMethod paymentMethod;
    private BigDecimal amount;
    private PaymentRecordStatus paymentStatus;
    private String paymentProvider;
    private LocalDateTime paidAt;
    private LocalDateTime createdAt;
}
