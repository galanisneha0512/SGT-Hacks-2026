package com.quickcourt.repository;

import com.quickcourt.dto.AdminUserResponse;
import com.quickcourt.model.User;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.List;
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

    public List<AdminUserResponse> findForAdmin(String role, Boolean active, String query, int page, int size) {
        StringBuilder sql = new StringBuilder("""
            SELECT user_id, full_name, email, phone, role, skill_level, active_yn, created_at, updated_at
            FROM users
            WHERE 1 = 1
            """);
        List<Object> params = new ArrayList<>();
        appendAdminFilters(sql, params, role, active, query);
        sql.append(" ORDER BY created_at DESC, user_id DESC LIMIT ? OFFSET ?");
        params.add(size);
        params.add(page * size);

        return jdbcTemplate.query(sql.toString(), (rs, rowNum) -> {
            Timestamp createdAt = rs.getTimestamp("created_at");
            Timestamp updatedAt = rs.getTimestamp("updated_at");
            return new AdminUserResponse(
                    rs.getLong("user_id"),
                    rs.getString("full_name"),
                    rs.getString("email"),
                    rs.getString("phone"),
                    rs.getString("role"),
                    rs.getString("skill_level"),
                    rs.getInt("active_yn") == 1,
                    createdAt != null ? createdAt.toLocalDateTime() : null,
                    updatedAt != null ? updatedAt.toLocalDateTime() : null
            );
        }, params.toArray());
    }

    public long countForAdmin(String role, Boolean active, String query) {
        StringBuilder sql = new StringBuilder("SELECT COUNT(*) FROM users WHERE 1 = 1");
        List<Object> params = new ArrayList<>();
        appendAdminFilters(sql, params, role, active, query);
        Long count = jdbcTemplate.queryForObject(sql.toString(), Long.class, params.toArray());
        return count != null ? count : 0L;
    }

    public Optional<AdminUserResponse> findAdminUserById(Long userId) {
        String sql = """
            SELECT user_id, full_name, email, phone, role, skill_level, active_yn, created_at, updated_at
            FROM users
            WHERE user_id = ?
            """;
        return jdbcTemplate.query(sql, (rs, rowNum) -> {
            Timestamp createdAt = rs.getTimestamp("created_at");
            Timestamp updatedAt = rs.getTimestamp("updated_at");
            return new AdminUserResponse(
                    rs.getLong("user_id"),
                    rs.getString("full_name"),
                    rs.getString("email"),
                    rs.getString("phone"),
                    rs.getString("role"),
                    rs.getString("skill_level"),
                    rs.getInt("active_yn") == 1,
                    createdAt != null ? createdAt.toLocalDateTime() : null,
                    updatedAt != null ? updatedAt.toLocalDateTime() : null
            );
        }, userId).stream().findFirst();
    }

    public int updateActiveStatus(Long userId, boolean active) {
        return jdbcTemplate.update(
                "UPDATE users SET active_yn = ? WHERE user_id = ?",
                active ? 1 : 0,
                userId
        );
    }

    public boolean existsByEmailExcludingUser(String email, Long excludeUserId) {
        Integer count = jdbcTemplate.query(
                "SELECT COUNT(*) FROM users WHERE email = ? AND user_id <> ?",
                ps -> {
                    ps.setString(1, email);
                    ps.setLong(2, excludeUserId);
                },
                rs -> rs.next() ? rs.getInt(1) : 0
        );
        return count != null && count > 0;
    }

    public int updateProfile(Long userId, String fullName, String email, String phone, String skillLevel) {
        return jdbcTemplate.update(
                "UPDATE users SET full_name = ?, email = ?, phone = ?, skill_level = ? WHERE user_id = ? AND active_yn = 1",
                fullName,
                email,
                phone,
                skillLevel,
                userId
        );
    }

    public record PlayerDirectoryItem(
            Long userId,
            String fullName,
            String skillLevel
    ) {}

    public List<PlayerDirectoryItem> findActivePlayers(Long excludeUserId, String skillLevel, String query) {
        StringBuilder sql = new StringBuilder("""
            SELECT user_id, full_name, skill_level
            FROM users
            WHERE active_yn = 1
              AND role = 'PLAYER'
              AND user_id <> ?
            """);
        List<Object> params = new ArrayList<>();
        params.add(excludeUserId);
        if (skillLevel != null && !skillLevel.isBlank()) {
            sql.append(" AND UPPER(skill_level) = UPPER(?)");
            params.add(skillLevel.trim());
        }
        if (query != null && !query.isBlank()) {
            sql.append(" AND LOWER(full_name) LIKE ?");
            params.add("%" + query.trim().toLowerCase() + "%");
        }
        sql.append(" ORDER BY full_name ASC LIMIT 50");

        return jdbcTemplate.query(
                sql.toString(),
                ps -> {
                    for (int i = 0; i < params.size(); i++) {
                        ps.setObject(i + 1, params.get(i));
                    }
                },
                (rs, rowNum) -> new PlayerDirectoryItem(
                        rs.getLong("user_id"),
                        rs.getString("full_name"),
                        rs.getString("skill_level")
                )
        );
    }

    private void appendAdminFilters(StringBuilder sql, List<Object> params, String role, Boolean active, String query) {
        if (role != null && !role.isBlank()) {
            sql.append(" AND role = ?");
            params.add(role.trim().toUpperCase());
        }
        if (active != null) {
            sql.append(" AND active_yn = ?");
            params.add(active ? 1 : 0);
        }
        if (query != null && !query.isBlank()) {
            String like = "%" + query.trim().toLowerCase() + "%";
            sql.append(" AND (LOWER(full_name) LIKE ? OR LOWER(email) LIKE ? OR COALESCE(phone, '') LIKE ?)");
            params.add(like);
            params.add(like);
            params.add(like);
        }
    }
}
