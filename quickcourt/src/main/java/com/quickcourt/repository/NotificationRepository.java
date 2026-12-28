package com.quickcourt.repository;

import com.quickcourt.model.Notification;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.util.List;

@Repository
public class NotificationRepository {

    private static final RowMapper<Notification> ROW_MAPPER = (rs, rowNum) -> {
        Notification n = new Notification();
        n.setNotificationId(rs.getLong("notification_id"));
        n.setUserId(rs.getLong("user_id"));
        n.setTitle(rs.getString("title"));
        n.setMessage(rs.getString("message"));
        n.setNotificationType(rs.getString("notification_type"));
        long refId = rs.getLong("reference_id");
        n.setReferenceId(rs.wasNull() ? null : refId);
        n.setRead(rs.getInt("is_read") == 1);
        Timestamp created = rs.getTimestamp("created_at");
        n.setCreatedAt(created != null ? created.toLocalDateTime() : null);
        return n;
    };

    private final JdbcTemplate jdbcTemplate;

    public NotificationRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public void save(Long userId, String title, String message, String type, Long referenceId) {
        String sql = """
            INSERT INTO notifications (
                user_id, title, message, notification_type, reference_id, is_read, active_yn
            ) VALUES (?, ?, ?, ?, ?, 0, 1)
            """;
        jdbcTemplate.update(sql, userId, title, message, type, referenceId);
    }

    public List<Notification> findByUserId(Long userId, int page, int size) {
        String sql = """
            SELECT *
            FROM notifications
            WHERE user_id = ? AND active_yn = 1
            ORDER BY created_at DESC, notification_id DESC
            LIMIT ? OFFSET ?
            """;
        return jdbcTemplate.query(
                sql,
                ps -> {
                    ps.setLong(1, userId);
                    ps.setInt(2, size);
                    ps.setInt(3, page * size);
                },
                ROW_MAPPER
        );
    }

    public long countByUserId(Long userId) {
        String sql = "SELECT COUNT(*) FROM notifications WHERE user_id = ? AND active_yn = 1";
        Long count = jdbcTemplate.query(
                sql,
                ps -> ps.setLong(1, userId),
                rs -> rs.next() ? rs.getLong(1) : 0L
        );
        return count != null ? count : 0L;
    }

    public long countUnread(Long userId) {
        String sql = """
            SELECT COUNT(*)
            FROM notifications
            WHERE user_id = ? AND active_yn = 1 AND is_read = 0
            """;
        Long count = jdbcTemplate.query(
                sql,
                ps -> ps.setLong(1, userId),
                rs -> rs.next() ? rs.getLong(1) : 0L
        );
        return count != null ? count : 0L;
    }

    public int markRead(Long notificationId, Long userId) {
        String sql = """
            UPDATE notifications
            SET is_read = 1
            WHERE notification_id = ? AND user_id = ? AND active_yn = 1
            """;
        return jdbcTemplate.update(sql, notificationId, userId);
    }

    public int markAllRead(Long userId) {
        String sql = """
            UPDATE notifications
            SET is_read = 1
            WHERE user_id = ? AND active_yn = 1 AND is_read = 0
            """;
        return jdbcTemplate.update(sql, userId);
    }
}
