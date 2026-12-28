package com.quickcourt.controller;

import com.quickcourt.dto.BookingResponse;
import com.quickcourt.dto.CancelBookingRequest;
import com.quickcourt.dto.CreateBookingRequest;
import com.quickcourt.dto.PagedResponse;
import com.quickcourt.model.BookingStatus;
import com.quickcourt.security.CustomUserDetails;
import com.quickcourt.service.BookingService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @PostMapping
    public ResponseEntity<BookingResponse> createBooking(
            @Valid @RequestBody CreateBookingRequest request,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(bookingService.createBooking(request, user));
    }

    @GetMapping("/my")
    public ResponseEntity<PagedResponse<BookingResponse>> getMyBookings(
            @AuthenticationPrincipal CustomUserDetails user,
            @RequestParam(required = false) BookingStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return ResponseEntity.ok(
                bookingService.getMyBookings(user.getUserId(), status, page, size)
        );
    }

    @GetMapping("/owner")
    public ResponseEntity<PagedResponse<BookingResponse>> getOwnerBookings(
            @AuthenticationPrincipal CustomUserDetails user,
            @RequestParam(required = false) Long facilityId,
            @RequestParam(required = false) BookingStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return ResponseEntity.ok(
                bookingService.getOwnerBookings(user.getUserId(), facilityId, status, page, size)
        );
    }

    @GetMapping("/{bookingId}")
    public ResponseEntity<BookingResponse> getBookingById(
            @PathVariable Long bookingId,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(bookingService.getBookingById(bookingId, user));
    }

    @PatchMapping("/{bookingId}/cancel")
    public ResponseEntity<BookingService.CancelBookingResult> cancelBooking(
            @PathVariable Long bookingId,
            @Valid @RequestBody(required = false) CancelBookingRequest request,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(bookingService.cancelBooking(bookingId, request, user));
    }
}
