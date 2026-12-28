package com.quickcourt.controller;

import com.quickcourt.dto.AdminAnalyticsResponse;
import com.quickcourt.dto.AdminAnalyticsResponse.OwnerAnalyticsResponse;
import com.quickcourt.repository.AdminAnalyticsRepository;
import com.quickcourt.security.CustomUserDetails;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class AdminAnalyticsController {

    private final AdminAnalyticsRepository analyticsRepository;

    public AdminAnalyticsController(AdminAnalyticsRepository analyticsRepository) {
        this.analyticsRepository = analyticsRepository;
    }

    @GetMapping("/admin/analytics")
    public ResponseEntity<AdminAnalyticsResponse> getAnalytics() {
        return ResponseEntity.ok(analyticsRepository.fetchAnalytics());
    }

    @GetMapping("/owner/analytics")
    public ResponseEntity<OwnerAnalyticsResponse> getOwnerAnalytics(
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(analyticsRepository.fetchOwnerAnalytics(user.getUserId()));
    }
}
