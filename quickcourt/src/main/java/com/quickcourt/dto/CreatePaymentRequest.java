package com.quickcourt.dto;

import com.quickcourt.model.PaymentMethod;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class CreatePaymentRequest {

    @NotNull(message = "Payment method is required")
    private PaymentMethod paymentMethod;

    @Size(max = 100, message = "Payment provider must be at most 100 characters")
    private String paymentProvider;

    // For local testing of failed-payment handling
    private boolean simulateFailure = false;
}
