package com.quickcourt.dto;

import java.time.LocalDateTime;

public record AdminUserResponse(
        Long userId,
        String fullName,
        String email,
        String phone,
        String role,
        String skillLevel,
        boolean active,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
