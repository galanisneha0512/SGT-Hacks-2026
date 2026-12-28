package com.quickcourt.controller;

import com.quickcourt.exception.ForbiddenOperationException;
import com.quickcourt.exception.ResourceNotFoundException;
import com.quickcourt.repository.EnquiryRepository;
import com.quickcourt.repository.EnquiryRepository.EnquiryItem;
import com.quickcourt.repository.FacilityRepository;
import com.quickcourt.security.CustomUserDetails;
import com.quickcourt.service.NotificationService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/enquiries")
public class EnquiryController {

    public record CreateEnquiryRequest(
            @NotNull(message = "Facility ID is required") Long facilityId,
            @NotBlank(message = "Subject is required") @Size(max = 150) String subject,
            @NotBlank(message = "Message is required") @Size(max = 2000) String message
    ) {}

    public record RespondEnquiryRequest(
            @NotBlank(message = "Response is required") @Size(max = 2000) String ownerResponse,
            boolean close
    ) {}

    private final EnquiryRepository enquiryRepository;
    private final FacilityRepository facilityRepository;
    private final NotificationService notificationService;

    public EnquiryController(
            EnquiryRepository enquiryRepository,
            FacilityRepository facilityRepository,
            NotificationService notificationService
    ) {
        this.enquiryRepository = enquiryRepository;
        this.facilityRepository = facilityRepository;
        this.notificationService = notificationService;
    }

    @PostMapping
    public ResponseEntity<EnquiryItem> create(
            @Valid @RequestBody CreateEnquiryRequest request,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        var facility = facilityRepository.findById(request.facilityId())
                .orElseThrow(() -> new ResourceNotFoundException("Facility not found with ID: " + request.facilityId()));

        Long id = enquiryRepository.save(
                user.getUserId(),
                facility.getFacilityId(),
                request.subject().trim(),
                request.message().trim()
        );

        notificationService.notify(
                facility.getOwnerId(),
                "New Enquiry",
                user.getFullName() + " sent an enquiry about " + facility.getFacilityName() + ".",
                "SYSTEM",
                id
        );

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(enquiryRepository.findById(id).orElseThrow());
    }

    @GetMapping("/my")
    public ResponseEntity<List<EnquiryItem>> myEnquiries(
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(enquiryRepository.findByUserId(user.getUserId()));
    }

    @GetMapping("/owner")
    public ResponseEntity<List<EnquiryItem>> ownerEnquiries(
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(enquiryRepository.findByOwnerId(user.getUserId()));
    }

    @PatchMapping("/{enquiryId}/respond")
    public ResponseEntity<EnquiryItem> respond(
            @PathVariable Long enquiryId,
            @Valid @RequestBody RespondEnquiryRequest request,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        EnquiryItem enquiry = enquiryRepository.findById(enquiryId)
                .orElseThrow(() -> new ResourceNotFoundException("Enquiry not found with ID: " + enquiryId));

        boolean isAdmin = "ADMIN".equalsIgnoreCase(user.getRole());
        if (!isAdmin && !enquiry.facilityOwnerId().equals(user.getUserId())) {
            throw new ForbiddenOperationException("Only the facility owner or an admin can respond to this enquiry");
        }

        String status = request.close() ? "CLOSED" : "RESPONDED";
        enquiryRepository.respond(enquiryId, request.ownerResponse().trim(), status);

        notificationService.notify(
                enquiry.userId(),
                "Enquiry Response",
                "Owner responded to your enquiry: " + enquiry.subject(),
                "SYSTEM",
                enquiryId
        );

        return ResponseEntity.ok(enquiryRepository.findById(enquiryId).orElseThrow());
    }
}
