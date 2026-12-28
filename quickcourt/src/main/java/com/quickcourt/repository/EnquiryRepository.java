package com.quickcourt.repository;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public class EnquiryRepository {

    public record EnquiryItem(
            Long enquiryId,
            Long userId,
            String userName,
            Long facilityId,
            String facilityName,
            Long facilityOwnerId,
            String subject,
            String message,
            String ownerResponse,
            String enquiryStatus,
            LocalDateTime respondedAt,
            LocalDateTime createdAt
    ) {}

    private static final String BASE_SELECT = """
        SELECT e.enquiry_id, e.user_id, u.full_name, e.facility_id, f.facility_name,
               f.owner_id AS facility_owner_id, e.subject, e.message, e.owner_response,
               e.enquiry_status, e.responded_at, e.created_at
        FROM enquiries e
        JOIN users u ON u.user_id = e.user_id
        JOIN facilities f ON f.facility_id = e.facility_id
        WHERE e.active_yn = 1
        """;

    private static final RowMapper<EnquiryItem> ROW_MAPPER = (rs, rowNum) -> {
        Timestamp responded = rs.getTimestamp("responded_at");
        Timestamp created = rs.getTimestamp("created_at");
        return new EnquiryItem(
                rs.getLong("enquiry_id"),
                rs.getLong("user_id"),
                rs.getString("full_name"),
                rs.getLong("facility_id"),
                rs.getString("facility_name"),
                rs.getLong("facility_owner_id"),
                rs.getString("subject"),
                rs.getString("message"),
                rs.getString("owner_response"),
                rs.getString("enquiry_status"),
                responded != null ? responded.toLocalDateTime() : null,
                created != null ? created.toLocalDateTime() : null
        );
    };

    private final JdbcTemplate jdbcTemplate;

    public EnquiryRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public Long save(Long userId, Long facilityId, String subject, String message) {
        String sql = """
            INSERT INTO enquiries (user_id, facility_id, subject, message, enquiry_status, active_yn)
            VALUES (?, ?, ?, ?, 'OPEN', 1)
            """;
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(connection -> {
            PreparedStatement ps = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            ps.setLong(1, userId);
            ps.setLong(2, facilityId);
            ps.setString(3, subject);
            ps.setString(4, message);
            return ps;
        }, keyHolder);
        Number key = keyHolder.getKey();
        if (key == null) {
            throw new IllegalStateException("Could not retrieve generated enquiry ID");
        }
        return key.longValue();
    }

    public Optional<EnquiryItem> findById(Long enquiryId) {
        return jdbcTemplate.query(
                BASE_SELECT + " AND e.enquiry_id = ?",
                ps -> ps.setLong(1, enquiryId),
                ROW_MAPPER
        ).stream().findFirst();
    }

    public List<EnquiryItem> findByUserId(Long userId) {
        return jdbcTemplate.query(
                BASE_SELECT + " AND e.user_id = ? ORDER BY e.created_at DESC",
                ps -> ps.setLong(1, userId),
                ROW_MAPPER
        );
    }

    public List<EnquiryItem> findByOwnerId(Long ownerId) {
        return jdbcTemplate.query(
                BASE_SELECT + " AND f.owner_id = ? ORDER BY e.created_at DESC",
                ps -> ps.setLong(1, ownerId),
                ROW_MAPPER
        );
    }

    public int respond(Long enquiryId, String response, String status) {
        String sql = """
            UPDATE enquiries
            SET owner_response = ?, enquiry_status = ?, responded_at = NOW()
            WHERE enquiry_id = ? AND active_yn = 1
            """;
        return jdbcTemplate.update(sql, response, status, enquiryId);
    }
}
