package com.quickcourt.service;

import com.quickcourt.dto.RegisterRequest;
import com.quickcourt.dto.RegisterResponse;
import com.quickcourt.model.User;
import com.quickcourt.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Locale;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public RegisterResponse register(RegisterRequest request) {
        String email = request.getEmail().trim().toLowerCase(Locale.ROOT);

        if (userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException(
                    "An account with this email already exists"
            );
        }

        String role = resolveRegistrationRole(request.getRole());
        String phone = trimToNull(request.getPhone());
        String hashedPassword = passwordEncoder.encode(request.getPassword());

        User user = new User(
                null,
                request.getFullName().trim(),
                email,
                phone,
                role
        );

        User savedUser = userRepository.save(user, hashedPassword);

        return new RegisterResponse(
                savedUser.getUserId(),
                savedUser.getFullName(),
                savedUser.getEmail(),
                savedUser.getPhone(),
                savedUser.getRole(),
                "Registration successful"
        );
    }

    private String resolveRegistrationRole(String rawRole) {
        if (rawRole == null || rawRole.isBlank()) {
            return "PLAYER";
        }
        String normalized = rawRole.trim().toUpperCase(Locale.ROOT);
        if ("PLAYER".equals(normalized) || "OWNER".equals(normalized)) {
            return normalized;
        }
        throw new IllegalArgumentException("Role must be PLAYER or OWNER");
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
