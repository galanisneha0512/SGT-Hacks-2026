package com.quickcourt.controller;

import com.quickcourt.dto.AdminPaymentResponse;
import com.quickcourt.dto.PagedResponse;
import com.quickcourt.dto.PaymentResponse;
import com.quickcourt.model.PaymentMethod;
import com.quickcourt.model.PaymentRecordStatus;
import com.quickcourt.repository.PaymentRepository;
import com.quickcourt.service.PaymentService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/payments")
public class AdminPaymentController {

    private static final int MAX_PAGE_SIZE = 50;
    private final PaymentRepository paymentRepository;
    private final PaymentService paymentService;

    public AdminPaymentController(
            PaymentRepository paymentRepository,
            PaymentService paymentService
    ) {
        this.paymentRepository = paymentRepository;
        this.paymentService = paymentService;
    }

    @GetMapping
    public ResponseEntity<PagedResponse<AdminPaymentResponse>> listPayments(
            @RequestParam(required = false) PaymentRecordStatus status,
            @RequestParam(required = false) PaymentMethod method,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), MAX_PAGE_SIZE);

        List<AdminPaymentResponse> items = paymentRepository.findForAdmin(status, method, safePage, safeSize);
        long total = paymentRepository.countForAdmin(status, method);
        return ResponseEntity.ok(PagedResponse.of(items, safePage, safeSize, total));
    }

    @PatchMapping("/{paymentId}/complete-refund")
    public ResponseEntity<PaymentResponse> completeRefund(@PathVariable Long paymentId) {
        return ResponseEntity.ok(paymentService.completeRefund(paymentId));
    }
}
