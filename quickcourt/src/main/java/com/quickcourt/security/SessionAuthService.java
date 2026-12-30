package com.quickcourt.security;

import com.quickcourt.repository.UserSessionRepository;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;

/**
 * Database-backed opaque HttpOnly cookie sessions (no JWT).
 * Survives server restarts/sleep and immediately reflects profile updates and admin bans.
 */
@Service
public class SessionAuthService {

    public static final String COOKIE_NAME = "QC_SESSION";
    private static final Duration SESSION_TTL = Duration.ofDays(30);
    private static final int TOKEN_BYTES = 32;

    private static final Logger log = LoggerFactory.getLogger(SessionAuthService.class);
    private final SecureRandom secureRandom = new SecureRandom();
    private final UserSessionRepository sessionRepository;

    @Value("${COOKIE_SECURE:false}")
    private boolean cookieSecure;

    @Value("${COOKIE_SAME_SITE:Lax}")
    private String cookieSameSite;

    public SessionAuthService(UserSessionRepository sessionRepository) {
        this.sessionRepository = sessionRepository;
    }

    public ResponseCookie createSessionCookie(Long userId) {
        byte[] bytes = new byte[TOKEN_BYTES];
        secureRandom.nextBytes(bytes);
        String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        String tokenHash = hashToken(rawToken);

        Instant now = Instant.now();
        sessionRepository.createSession(tokenHash, userId, now, now.plus(SESSION_TTL));

        return ResponseCookie.from(COOKIE_NAME, rawToken)
                .httpOnly(true)
                .secure(cookieSecure)
                .sameSite(cookieSameSite)
                .path("/")
                .maxAge(SESSION_TTL)
                .build();
    }

    public Optional<CustomUserDetails> resolveUser(HttpServletRequest request) {
        String rawToken = extractToken(request);
        if (rawToken == null || rawToken.isBlank()) {
            return Optional.empty();
        }
        return sessionRepository.findActiveUserByTokenHash(hashToken(rawToken), Instant.now());
    }

    public ResponseCookie clearSessionAndBuildExpiredCookie(HttpServletRequest request) {
        String rawToken = extractToken(request);
        if (rawToken != null && !rawToken.isBlank()) {
            sessionRepository.deleteByTokenHash(hashToken(rawToken));
        }
        return ResponseCookie.from(COOKIE_NAME, "")
                .httpOnly(true)
                .secure(cookieSecure)
                .sameSite(cookieSameSite)
                .path("/")
                .maxAge(0)
                .build();
    }

    public ResponseCookie buildExpiredLegacyJSessionCookie() {
        return ResponseCookie.from("JSESSIONID", "")
                .httpOnly(true)
                .secure(cookieSecure)
                .sameSite(cookieSameSite)
                .path("/")
                .maxAge(0)
                .build();
    }

    @Scheduled(fixedRate = 3_600_000)
    public void cleanupExpiredSessions() {
        int removed = sessionRepository.deleteExpired(Instant.now());
        if (removed > 0) {
            log.debug("Cleaned up {} expired sessions", removed);
        }
    }

    private String extractToken(HttpServletRequest request) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) {
            return null;
        }
        for (Cookie cookie : cookies) {
            if (COOKIE_NAME.equals(cookie.getName())) {
                return cookie.getValue();
            }
        }
        return null;
    }

    private String hashToken(String rawToken) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hashed = digest.digest(rawToken.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hashed);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 algorithm unavailable", e);
        }
    }
}
