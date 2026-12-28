package com.quickcourt.controller;

import com.quickcourt.dto.AdminAnalyticsResponse;
import com.quickcourt.repository.AdminAnalyticsRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/analytics")
public class AdminAnalyticsController {

    private final AdminAnalyticsRepository analyticsRepository;

    public AdminAnalyticsController(AdminAnalyticsRepository analyticsRepository) {
        this.analyticsRepository = analyticsRepository;
    }

    @GetMapping
    public ResponseEntity<AdminAnalyticsResponse> getAnalytics() {
        return ResponseEntity.ok(analyticsRepository.fetchAnalytics());
    }
}
