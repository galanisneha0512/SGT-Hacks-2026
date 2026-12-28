package com.quickcourt.controller;

import com.quickcourt.dto.CreatePaymentRequest;
import com.quickcourt.dto.PaymentResponse;
import com.quickcourt.security.CustomUserDetails;
import com.quickcourt.service.PaymentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/bookings/{bookingId}/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @PostMapping
    public ResponseEntity<PaymentResponse> processPayment(
            @PathVariable Long bookingId,
            @Valid @RequestBody CreatePaymentRequest request,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(paymentService.processPayment(bookingId, request, user));
    }

    @GetMapping
    public ResponseEntity<List<PaymentResponse>> getBookingPayments(
            @PathVariable Long bookingId,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(paymentService.getBookingPayments(bookingId, user));
    }
}
