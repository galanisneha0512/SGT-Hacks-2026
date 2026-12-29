package com.quickcourt.controller;

import com.quickcourt.dto.PagedResponse;
import com.quickcourt.exception.ConflictException;
import com.quickcourt.exception.ForbiddenOperationException;
import com.quickcourt.exception.ResourceNotFoundException;
import com.quickcourt.repository.FacilityRepository;
import com.quickcourt.repository.MatchRepository;
import com.quickcourt.repository.MatchRepository.LockedMatch;
import com.quickcourt.repository.MatchRepository.MatchItem;
import com.quickcourt.security.CustomUserDetails;
import com.quickcourt.service.NotificationService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@RestController
@RequestMapping("/api/matches")
public class MatchController {

    private static final Set<String> VALID_SKILLS = Set.of("BEGINNER", "INTERMEDIATE", "ADVANCED", "ALL");

    public record CreateMatchRequest(
            @NotNull(message = "Facility ID is required") Long facilityId,
            @NotNull(message = "Sport ID is required") Long sportId,
            @NotBlank(message = "Title is required") @Size(max = 150) String title,
            @Size(max = 2000) String description,
            @NotNull(message = "Start time is required") LocalDateTime startTime,
            @NotNull(message = "End time is required") LocalDateTime endTime,
            String skillLevel,
            @NotNull(message = "maxPlayers is required") @Min(2) Integer maxPlayers,
            @DecimalMin(value = "0.0") BigDecimal entryFee
    ) {}

    public record InvitePlayerRequest(
            @NotNull(message = "Invited user ID is required") Long invitedUserId,
            @Size(max = 200) String note
    ) {}

    public record MatchResponse(
            MatchItem match,
            int spotsRemaining,
            BigDecimal estimatedSplitCostPerPlayer
    ) {
        static MatchResponse from(MatchItem m) {
            int remaining = Math.max(0, m.maxPlayers() - m.joinedPlayers());
            int divisor = Math.max(1, m.joinedPlayers());
            BigDecimal fee = m.entryFee() != null ? m.entryFee() : BigDecimal.ZERO;
            BigDecimal split = fee.divide(BigDecimal.valueOf(divisor), 2, RoundingMode.HALF_UP);
            return new MatchResponse(m, remaining, split);
        }
    }

    private final MatchRepository matchRepository;
    private final FacilityRepository facilityRepository;
    private final NotificationService notificationService;

    public MatchController(
            MatchRepository matchRepository,
            FacilityRepository facilityRepository,
            NotificationService notificationService
    ) {
        this.matchRepository = matchRepository;
        this.facilityRepository = facilityRepository;
        this.notificationService = notificationService;
    }

    @GetMapping
    public ResponseEntity<PagedResponse<MatchResponse>> discover(
            @RequestParam(required = false) Long sportId,
            @RequestParam(required = false) String skillLevel,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 50);

        List<MatchResponse> items = matchRepository
                .discover(sportId, skillLevel, status, safePage, safeSize)
                .stream()
                .map(MatchResponse::from)
                .toList();
        long total = matchRepository.countDiscover(sportId, skillLevel, status);
        return ResponseEntity.ok(PagedResponse.of(items, safePage, safeSize, total));
    }

    @GetMapping("/my")
    public ResponseEntity<List<MatchResponse>> myMatches(
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(
                matchRepository.findMyMatches(user.getUserId())
                        .stream()
                        .map(MatchResponse::from)
                        .toList()
        );
    }

    @GetMapping("/{matchId}")
    public ResponseEntity<MatchResponse> getMatch(@PathVariable Long matchId) {
        MatchItem item = matchRepository.findById(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found with ID: " + matchId));
        return ResponseEntity.ok(MatchResponse.from(item));
    }

    @PostMapping
    @Transactional
    public ResponseEntity<MatchResponse> createMatch(
            @Valid @RequestBody CreateMatchRequest request,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        if (!request.endTime().isAfter(request.startTime())) {
            throw new IllegalArgumentException("Match end time must be after start time");
        }
        if (!request.startTime().isAfter(LocalDateTime.now())) {
            throw new IllegalArgumentException("Match must be scheduled in the future");
        }

        facilityRepository.findById(request.facilityId())
                .orElseThrow(() -> new ResourceNotFoundException("Facility not found with ID: " + request.facilityId()));

        if (facilityRepository.findActiveSportIds(List.of(request.sportId())).isEmpty()) {
            throw new IllegalArgumentException("Invalid or inactive sport ID: " + request.sportId());
        }

        String skill = (request.skillLevel() == null || request.skillLevel().isBlank())
                ? "ALL"
                : request.skillLevel().trim().toUpperCase(Locale.ROOT);
        if (!VALID_SKILLS.contains(skill)) {
            throw new IllegalArgumentException("skillLevel must be BEGINNER, INTERMEDIATE, ADVANCED, or ALL");
        }

        BigDecimal fee = request.entryFee() != null ? request.entryFee() : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        String desc = request.description() == null ? null : request.description().trim();

        Long matchId = matchRepository.save(
                user.getUserId(),
                request.facilityId(),
                request.sportId(),
                request.title().trim(),
                (desc != null && desc.isEmpty()) ? null : desc,
                request.startTime(),
                request.endTime(),
                skill,
                request.maxPlayers(),
                fee
        );

        // Host automatically joins as player #1
        matchRepository.addOrRejoinParticipant(matchId, user.getUserId());

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(MatchResponse.from(matchRepository.findById(matchId).orElseThrow()));
    }

    @PostMapping("/{matchId}/join")
    @Transactional
    public ResponseEntity<MatchResponse> joinMatch(
            @PathVariable Long matchId,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        // Row lock on the match guarantees maxPlayers can never be exceeded concurrently
        LockedMatch match = matchRepository.lockMatch(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found with ID: " + matchId));

        if (!"OPEN".equals(match.matchStatus())) {
            throw new ConflictException("Cannot join a match with status: " + match.matchStatus());
        }
        if (matchRepository.isParticipantJoined(matchId, user.getUserId())) {
            throw new ConflictException("You have already joined this match");
        }

        int current = matchRepository.countJoined(matchId);
        if (current >= match.maxPlayers()) {
            matchRepository.updateMatchStatus(matchId, "FULL");
            throw new ConflictException("This match is already full");
        }

        matchRepository.addOrRejoinParticipant(matchId, user.getUserId());
        if (current + 1 >= match.maxPlayers()) {
            matchRepository.updateMatchStatus(matchId, "FULL");
        }

        notificationService.notify(
                match.hostUserId(),
                "Player Joined Match",
                user.getFullName() + " joined your match: " + match.title(),
                "MATCH",
                matchId
        );

        return ResponseEntity.ok(MatchResponse.from(matchRepository.findById(matchId).orElseThrow()));
    }

    @PostMapping("/{matchId}/leave")
    @Transactional
    public ResponseEntity<MatchResponse> leaveMatch(
            @PathVariable Long matchId,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        LockedMatch match = matchRepository.lockMatch(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found with ID: " + matchId));

        if (match.hostUserId().equals(user.getUserId())) {
            throw new IllegalArgumentException("Host cannot leave their own match; cancel it instead");
        }
        int updated = matchRepository.cancelParticipant(matchId, user.getUserId());
        if (updated == 0) {
            throw new ResourceNotFoundException("You are not currently joined in this match");
        }

        if ("FULL".equals(match.matchStatus())) {
            matchRepository.updateMatchStatus(matchId, "OPEN");
        }

        return ResponseEntity.ok(MatchResponse.from(matchRepository.findById(matchId).orElseThrow()));
    }

    @PatchMapping("/{matchId}/cancel")
    @Transactional
    public ResponseEntity<MatchResponse> cancelMatch(
            @PathVariable Long matchId,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        LockedMatch match = matchRepository.lockMatch(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found with ID: " + matchId));

        boolean isAdmin = "ADMIN".equalsIgnoreCase(user.getRole());
        if (!isAdmin && !match.hostUserId().equals(user.getUserId())) {
            throw new ForbiddenOperationException("Only the match host or an admin can cancel this match");
        }
        if ("CANCELLED".equals(match.matchStatus()) || "COMPLETED".equals(match.matchStatus())) {
            throw new ConflictException("Match is already " + match.matchStatus());
        }

        matchRepository.updateMatchStatus(matchId, "CANCELLED");

        for (Long participantId : matchRepository.findJoinedUserIds(matchId)) {
            if (!participantId.equals(user.getUserId())) {
                notificationService.notify(
                        participantId,
                        "Match Cancelled",
                        "Match '" + match.title() + "' has been cancelled by the host.",
                        "MATCH",
                        matchId
                );
            }
        }

        return ResponseEntity.ok(MatchResponse.from(matchRepository.findById(matchId).orElseThrow()));
    }

    @PostMapping("/{matchId}/invite")
    public ResponseEntity<java.util.Map<String, String>> invitePlayer(
            @PathVariable Long matchId,
            @Valid @RequestBody InvitePlayerRequest request,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        MatchItem match = matchRepository.findById(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found with ID: " + matchId));

        if (!"OPEN".equals(match.matchStatus())) {
            throw new ConflictException("Can only invite players to an OPEN match");
        }
        if (request.invitedUserId().equals(user.getUserId())) {
            throw new IllegalArgumentException("You cannot invite yourself");
        }
        if (matchRepository.isParticipantJoined(matchId, request.invitedUserId())) {
            throw new ConflictException("Player has already joined this match");
        }

        String extra = (request.note() != null && !request.note().isBlank())
                ? " — \"" + request.note().trim() + "\""
                : "";

        notificationService.notify(
                request.invitedUserId(),
                "Match Invite: " + match.title(),
                user.getFullName() + " invited you to join " + match.title()
                        + " at " + match.facilityName() + extra,
                "MATCH",
                matchId
        );

        return ResponseEntity.ok(java.util.Map.of("message", "Invite sent successfully"));
    }

    @PostMapping("/{matchId}/decline-invite")
    public ResponseEntity<java.util.Map<String, String>> declineInvite(
            @PathVariable Long matchId,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        MatchItem match = matchRepository.findById(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found with ID: " + matchId));

        if (!match.hostUserId().equals(user.getUserId())) {
            notificationService.notify(
                    match.hostUserId(),
                    "Invite Declined",
                    user.getFullName() + " declined your invite to " + match.title() + ".",
                    "MATCH",
                    matchId
            );
        }

        return ResponseEntity.ok(java.util.Map.of("message", "Invite declined"));
    }

    @GetMapping("/{matchId}/participants")
    public ResponseEntity<List<MatchRepository.MatchParticipantContact>> getParticipants(
            @PathVariable Long matchId,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        MatchItem match = matchRepository.findById(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found with ID: " + matchId));

        boolean isAdmin = "ADMIN".equalsIgnoreCase(user.getRole());
        boolean isHost = match.hostUserId().equals(user.getUserId());
        boolean isJoined = matchRepository.isParticipantJoined(matchId, user.getUserId());
        if (!isAdmin && !isHost && !isJoined) {
            throw new ForbiddenOperationException("Join this match to view teammates' contact details");
        }

        return ResponseEntity.ok(matchRepository.findJoinedParticipants(matchId, match.hostUserId()));
    }
}
