package com.quickcourt.dto;

import com.quickcourt.security.CustomUserDetails;

public record AuthResponse(
        Long userId,
        String fullName,
        String email,
        String phone,
        String role,
        String message
) {
    public static AuthResponse from(CustomUserDetails user, String message) {
        return new AuthResponse(
                user.getUserId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getRole(),
                message
        );
    }
}
