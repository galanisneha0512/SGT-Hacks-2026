package com.quickcourt.dto;

public record RegisterResponse(
        Long userId,
        String fullName,
        String email,
        String phone,
        String role,
        String message
) {}