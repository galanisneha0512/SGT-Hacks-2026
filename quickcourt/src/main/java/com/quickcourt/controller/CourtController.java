package com.quickcourt.controller;

import com.quickcourt.dto.CourtBlockResponse;
import com.quickcourt.dto.CourtHourResponse;
import com.quickcourt.dto.CourtHoursBulkRequest;
import com.quickcourt.dto.CourtResponse;
import com.quickcourt.dto.CreateCourtBlockRequest;
import com.quickcourt.dto.CreateCourtRequest;
import com.quickcourt.dto.SlotAvailabilityResponse;
import com.quickcourt.dto.UpdateCourtRequest;
import com.quickcourt.security.CustomUserDetails;
import com.quickcourt.service.CourtService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class CourtController {

    private final CourtService courtService;

    public CourtController(CourtService courtService) {
        this.courtService = courtService;
    }

    // ---- Courts ----
    @PostMapping("/facilities/{facilityId}/courts")
    public ResponseEntity<CourtResponse> createCourt(
            @PathVariable Long facilityId,
            @Valid @RequestBody CreateCourtRequest request,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        request.setOwnerId(user.getUserId());
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(courtService.createCourt(facilityId, request));
    }

    @GetMapping("/facilities/{facilityId}/courts")
    public ResponseEntity<List<CourtResponse>> listCourts(
            @PathVariable Long facilityId
    ) {
        return ResponseEntity.ok(courtService.getCourtsByFacility(facilityId));
    }

    @GetMapping("/courts/{courtId}")
    public ResponseEntity<CourtResponse> getCourt(@PathVariable Long courtId) {
        return ResponseEntity.ok(courtService.getCourtById(courtId));
    }

    @PutMapping("/courts/{courtId}")
    public ResponseEntity<CourtResponse> updateCourt(
            @PathVariable Long courtId,
            @Valid @RequestBody UpdateCourtRequest request,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        request.setOwnerId(user.getUserId());
        return ResponseEntity.ok(courtService.updateCourt(courtId, request));
    }

    @DeleteMapping("/courts/{courtId}")
    public ResponseEntity<Map<String, String>> deleteCourt(
            @PathVariable Long courtId,
            @RequestParam(required = false) Long ownerId,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        courtService.deleteCourt(courtId, user.getUserId());
        return ResponseEntity.ok(Map.of("message", "Court deleted successfully"));
    }

    // ---- Weekly Hours ----
    @PutMapping("/courts/{courtId}/hours")
    public ResponseEntity<List<CourtHourResponse>> saveCourtHours(
            @PathVariable Long courtId,
            @Valid @RequestBody CourtHoursBulkRequest request,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        request.setOwnerId(user.getUserId());
        return ResponseEntity.ok(courtService.saveCourtHours(courtId, request));
    }

    @GetMapping("/courts/{courtId}/hours")
    public ResponseEntity<List<CourtHourResponse>> getCourtHours(@PathVariable Long courtId) {
        return ResponseEntity.ok(courtService.getCourtHours(courtId));
    }

    // ---- Maintenance Blocks ----
    @PostMapping("/courts/{courtId}/blocks")
    public ResponseEntity<CourtBlockResponse> createBlock(
            @PathVariable Long courtId,
            @Valid @RequestBody CreateCourtBlockRequest request,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        request.setOwnerId(user.getUserId());
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(courtService.createBlock(courtId, request));
    }

    @GetMapping("/courts/{courtId}/blocks")
    public ResponseEntity<List<CourtBlockResponse>> getBlocks(
            @PathVariable Long courtId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime to
    ) {
        return ResponseEntity.ok(courtService.getBlocks(courtId, from, to));
    }

    @DeleteMapping("/courts/{courtId}/blocks/{blockId}")
    public ResponseEntity<Map<String, String>> deleteBlock(
            @PathVariable Long courtId,
            @PathVariable Long blockId,
            @RequestParam(required = false) Long ownerId,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        courtService.deleteBlock(courtId, blockId, user.getUserId());
        return ResponseEntity.ok(Map.of("message", "Maintenance block removed"));
    }

    // ---- Real-Time Slot Grid ----
    @GetMapping("/courts/{courtId}/availability")
    public ResponseEntity<SlotAvailabilityResponse> getAvailability(
            @PathVariable Long courtId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        return ResponseEntity.ok(courtService.getAvailability(courtId, date));
    }
}
