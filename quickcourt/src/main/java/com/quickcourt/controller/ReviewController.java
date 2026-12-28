package com.quickcourt.controller;

import com.quickcourt.dto.PagedResponse;
import com.quickcourt.exception.ConflictException;
import com.quickcourt.exception.ForbiddenOperationException;
import com.quickcourt.exception.ResourceNotFoundException;
import com.quickcourt.repository.ReviewRepository;
import com.quickcourt.repository.ReviewRepository.BookingForReview;
import com.quickcourt.repository.ReviewRepository.FacilityRatingSummary;
import com.quickcourt.repository.ReviewRepository.ReviewItem;
import com.quickcourt.security.CustomUserDetails;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class ReviewController {

    public record CreateReviewRequest(
            @NotNull(message = "Booking ID is required") Long bookingId,
            @NotNull(message = "Rating is required")
            @Min(value = 1, message = "Rating must be between 1 and 5")
            @Max(value = 5, message = "Rating must be between 1 and 5")
            Integer rating,
            @Size(max = 2000, message = "Review text must be at most 2000 characters")
            String reviewText
    ) {}

    public record FacilityReviewsResponse(
            FacilityRatingSummary summary,
            PagedResponse<ReviewItem> reviews
    ) {}

    private final ReviewRepository reviewRepository;

    public ReviewController(ReviewRepository reviewRepository) {
        this.reviewRepository = reviewRepository;
    }

    @PostMapping("/reviews")
    public ResponseEntity<Map<String, Object>> createReview(
            @Valid @RequestBody CreateReviewRequest request,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        BookingForReview booking = reviewRepository.findBookingForReview(request.bookingId())
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found with ID: " + request.bookingId()));

        if (!booking.userId().equals(user.getUserId())) {
            throw new ForbiddenOperationException("You can only review your own bookings");
        }
        if (!"COMPLETED".equals(booking.bookingStatus())) {
            throw new IllegalArgumentException("You can only review a COMPLETED booking");
        }
        if (reviewRepository.existsByBookingId(request.bookingId())) {
            throw new ConflictException("A review has already been submitted for this booking");
        }

        String text = request.reviewText() == null ? null : request.reviewText().trim();
        Long reviewId = reviewRepository.save(
                user.getUserId(),
                booking.facilityId(),
                booking.bookingId(),
                request.rating(),
                (text != null && text.isEmpty()) ? null : text
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "reviewId", reviewId,
                "message", "Review submitted successfully"
        ));
    }

    @GetMapping("/facilities/{facilityId}/reviews")
    public ResponseEntity<FacilityReviewsResponse> getFacilityReviews(
            @PathVariable Long facilityId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 50);

        FacilityRatingSummary summary = reviewRepository.getRatingSummary(facilityId);
        List<ReviewItem> items = reviewRepository.findByFacilityId(facilityId, safePage, safeSize);
        return ResponseEntity.ok(new FacilityReviewsResponse(
                summary,
                PagedResponse.of(items, safePage, safeSize, summary.reviewCount())
        ));
    }
}
