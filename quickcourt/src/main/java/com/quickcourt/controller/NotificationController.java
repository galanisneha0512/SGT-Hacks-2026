package com.quickcourt.controller;

import com.quickcourt.dto.NotificationResponse;
import com.quickcourt.dto.PagedResponse;
import com.quickcourt.security.CustomUserDetails;
import com.quickcourt.service.NotificationService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping("/my")
    public ResponseEntity<PagedResponse<NotificationResponse>> getMyNotifications(
            @AuthenticationPrincipal CustomUserDetails user,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return ResponseEntity.ok(
                notificationService.getMyNotifications(user.getUserId(), page, size)
        );
    }

    @GetMapping("/unread-count")
    public ResponseEntity<Map<String, Long>> getUnreadCount(
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(
                Map.of("unreadCount", notificationService.getUnreadCount(user.getUserId()))
        );
    }

    @PatchMapping("/{notificationId}/read")
    public ResponseEntity<Map<String, String>> markRead(
            @PathVariable Long notificationId,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        notificationService.markRead(notificationId, user.getUserId());
        return ResponseEntity.ok(Map.of("message", "Notification marked as read"));
    }

    @PatchMapping("/read-all")
    public ResponseEntity<Map<String, Object>> markAllRead(
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        int updated = notificationService.markAllRead(user.getUserId());
        return ResponseEntity.ok(Map.of(
                "message", "All notifications marked as read",
                "updatedCount", updated
        ));
    }
}
