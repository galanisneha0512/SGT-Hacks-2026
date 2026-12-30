package com.quickcourt.repository;

import com.quickcourt.security.CustomUserDetails;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Optional;

@Repository
public class UserSessionRepository {

    private static final Logger log = LoggerFactory.getLogger(UserSessionRepository.class);

    private final JdbcTemplate jdbcTemplate;

    public UserSessionRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @PostConstruct
    public void ensureTable() {
        String sql = """
            CREATE TABLE IF NOT EXISTS user_sessions (
                session_token_hash CHAR(64) PRIMARY KEY,
                user_id BIGINT NOT NULL,
                created_at DATETIME NOT NULL,
                expires_at DATETIME NOT NULL,
                INDEX idx_us_user (user_id),
                INDEX idx_us_expires (expires_at)
            )
            """;
        jdbcTemplate.execute(sql);
        log.info("Verified user_sessions table is ready");
    }

    public void createSession(String tokenHash, Long userId, Instant now, Instant expiresAt) {
        String sql = """
            INSERT INTO user_sessions (session_token_hash, user_id, created_at, expires_at)
            VALUES (?, ?, ?, ?)
            """;
        jdbcTemplate.update(sql, tokenHash, userId, toUtc(now), toUtc(expiresAt));
    }

    public Optional<CustomUserDetails> findActiveUserByTokenHash(String tokenHash, Instant now) {
        String sql = """
            SELECT u.user_id, u.full_name, u.email, u.phone, u.password_hash, u.role, u.active_yn
            FROM user_sessions s
            JOIN users u ON u.user_id = s.user_id
            WHERE s.session_token_hash = ?
              AND s.expires_at > ?
              AND u.active_yn = 1
            """;
        return jdbcTemplate.query(
                sql,
                ps -> {
                    ps.setString(1, tokenHash);
                    ps.setObject(2, toUtc(now));
                },
                (rs, rowNum) -> new CustomUserDetails(
                        rs.getLong("user_id"),
                        rs.getString("full_name"),
                        rs.getString("email"),
                        rs.getString("phone"),
                        rs.getString("password_hash"),
                        rs.getString("role"),
                        rs.getInt("active_yn") == 1
                )
        ).stream().findFirst();
    }

    public void deleteByTokenHash(String tokenHash) {
        jdbcTemplate.update(
                "DELETE FROM user_sessions WHERE session_token_hash = ?",
                tokenHash
        );
    }

    public int deleteExpired(Instant now) {
        return jdbcTemplate.update(
                "DELETE FROM user_sessions WHERE expires_at <= ?",
                toUtc(now)
        );
    }

    private LocalDateTime toUtc(Instant instant) {
        return LocalDateTime.ofInstant(instant, ZoneOffset.UTC);
    }
}
