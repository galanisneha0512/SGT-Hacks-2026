package com.quickcourt.controller;

import com.quickcourt.dto.AuthResponse;
import com.quickcourt.dto.LoginRequest;
import com.quickcourt.dto.RegisterRequest;
import com.quickcourt.dto.RegisterResponse;
import com.quickcourt.security.CustomUserDetails;
import com.quickcourt.security.SessionAuthService;
import com.quickcourt.service.UserService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Locale;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class UserController {

    private final UserService userService;
    private final AuthenticationManager authenticationManager;
    private final SessionAuthService sessionAuthService;

    public UserController(
            UserService userService,
            AuthenticationManager authenticationManager,
            SessionAuthService sessionAuthService
    ) {
        this.userService = userService;
        this.authenticationManager = authenticationManager;
        this.sessionAuthService = sessionAuthService;
    }

    @PostMapping("/register")
    public ResponseEntity<RegisterResponse> register(
            @Valid @RequestBody RegisterRequest request
    ) {
        RegisterResponse response = userService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletResponse httpResponse
    ) {
        String email = request.getEmail().trim().toLowerCase(Locale.ROOT);

        Authentication authentication = authenticationManager.authenticate(
                UsernamePasswordAuthenticationToken.unauthenticated(email, request.getPassword())
        );

        CustomUserDetails principal = (CustomUserDetails) authentication.getPrincipal();

        // Issue DB-backed opaque HttpOnly cookie (survives Render sleep/restarts; no JWT)
        ResponseCookie sessionCookie = sessionAuthService.createSessionCookie(principal.getUserId());
        httpResponse.addHeader(HttpHeaders.SET_COOKIE, sessionCookie.toString());
        httpResponse.addHeader(HttpHeaders.SET_COOKIE, sessionAuthService.buildExpiredLegacyJSessionCookie().toString());

        return ResponseEntity.ok(AuthResponse.from(principal, "Login successful"));
    }

    @GetMapping("/me")
    public ResponseEntity<AuthResponse> me(Authentication authentication) {
        if (authentication == null
                || !(authentication.getPrincipal() instanceof CustomUserDetails principal)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        return ResponseEntity.ok(AuthResponse.from(principal, "Authenticated"));
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, String>> logout(
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        ResponseCookie expiredSession = sessionAuthService.clearSessionAndBuildExpiredCookie(httpRequest);
        httpResponse.addHeader(HttpHeaders.SET_COOKIE, expiredSession.toString());
        httpResponse.addHeader(HttpHeaders.SET_COOKIE, sessionAuthService.buildExpiredLegacyJSessionCookie().toString());
        SecurityContextHolder.clearContext();

        return ResponseEntity.ok(Map.of("message", "Logged out successfully"));
    }
}
