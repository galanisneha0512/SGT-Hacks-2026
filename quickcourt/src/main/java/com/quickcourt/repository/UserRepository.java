package com.quickcourt.repository;

import com.quickcourt.model.User;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.util.Optional;

@Repository
public class UserRepository {

    public record AuthUserRow(
            Long userId,
            String fullName,
            String email,
            String phone,
            String passwordHash,
            String role,
            boolean active
    ) {}

    private final JdbcTemplate jdbcTemplate;

    public UserRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public boolean existsByEmail(String email) {
        String sql = """
            SELECT COUNT(*)
            FROM users
            WHERE email = ?
            """;

        Integer count = jdbcTemplate.query(
                sql,
                ps -> ps.setString(1, email),
                rs -> rs.next() ? rs.getInt(1) : 0
        );

        return count != null && count > 0;
    }

    public Optional<String> findRoleById(Long userId) {
        String sql = """
            SELECT role
            FROM users
            WHERE user_id = ? AND active_yn = 1
            """;

        return jdbcTemplate.query(
                sql,
                ps -> ps.setLong(1, userId),
                (rs, rowNum) -> rs.getString("role")
        ).stream().findFirst();
    }

    public Optional<AuthUserRow> findAuthUserByEmail(String email) {
        String sql = """
            SELECT user_id, full_name, email, phone, password_hash, role, active_yn
            FROM users
            WHERE email = ?
            """;

        return jdbcTemplate.query(
                sql,
                ps -> ps.setString(1, email),
                (rs, rowNum) -> new AuthUserRow(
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

    public User save(User user, String passwordHash) {
        String sql = """
            INSERT INTO users
            (full_name, email, password_hash, phone, role, active_yn)
            VALUES (?, ?, ?, ?, ?, 1)
            """;

        KeyHolder keyHolder = new GeneratedKeyHolder();

        jdbcTemplate.update(connection -> {
            PreparedStatement ps = connection.prepareStatement(
                    sql, Statement.RETURN_GENERATED_KEYS
            );

            ps.setString(1, user.getFullName());
            ps.setString(2, user.getEmail());
            ps.setString(3, passwordHash);
            ps.setString(4, user.getPhone());
            ps.setString(5, user.getRole());

            return ps;
        }, keyHolder);

        Number key = keyHolder.getKey();

        if (key == null) {
            throw new IllegalStateException(
                    "Could not retrieve generated user ID"
            );
        }

        return new User(
                key.longValue(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getRole()
        );
    }
}
