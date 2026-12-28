package com.quickcourt.repository;

import org.springframework.jdbc.core.JdbcTemplate;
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
public class ReviewRepository {

    public record ReviewItem(
            Long reviewId,
            Long userId,
            String userName,
            Long facilityId,
            Long bookingId,
            int rating,
            String reviewText,
            LocalDateTime createdAt
    ) {}

    public record FacilityRatingSummary(
            Long facilityId,
            double averageRating,
            long reviewCount
    ) {}

    public record BookingForReview(
            Long bookingId,
            Long userId,
            Long facilityId,
            String bookingStatus
    ) {}

    private final JdbcTemplate jdbcTemplate;

    public ReviewRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public Optional<BookingForReview> findBookingForReview(Long bookingId) {
        String sql = """
            SELECT b.booking_id, b.user_id, c.facility_id, b.booking_status
            FROM bookings b
            JOIN courts c ON c.court_id = b.court_id
            WHERE b.booking_id = ? AND b.active_yn = 1
            """;
        return jdbcTemplate.query(
                sql,
                ps -> ps.setLong(1, bookingId),
                (rs, rowNum) -> new BookingForReview(
                        rs.getLong("booking_id"),
                        rs.getLong("user_id"),
                        rs.getLong("facility_id"),
                        rs.getString("booking_status")
                )
        ).stream().findFirst();
    }

    public boolean existsByBookingId(Long bookingId) {
        Integer count = jdbcTemplate.query(
                "SELECT COUNT(*) FROM reviews WHERE booking_id = ?",
                ps -> ps.setLong(1, bookingId),
                rs -> rs.next() ? rs.getInt(1) : 0
        );
        return count != null && count > 0;
    }

    public Long save(Long userId, Long facilityId, Long bookingId, int rating, String reviewText) {
        String sql = """
            INSERT INTO reviews (user_id, facility_id, booking_id, rating, review_text, active_yn)
            VALUES (?, ?, ?, ?, ?, 1)
            """;
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(connection -> {
            PreparedStatement ps = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            ps.setLong(1, userId);
            ps.setLong(2, facilityId);
            ps.setLong(3, bookingId);
            ps.setInt(4, rating);
            ps.setString(5, reviewText);
            return ps;
        }, keyHolder);
        Number key = keyHolder.getKey();
        if (key == null) {
            throw new IllegalStateException("Could not retrieve generated review ID");
        }
        return key.longValue();
    }

    public List<ReviewItem> findByFacilityId(Long facilityId, int page, int size) {
        String sql = """
            SELECT r.review_id, r.user_id, u.full_name, r.facility_id,
                   r.booking_id, r.rating, r.review_text, r.created_at
            FROM reviews r
            JOIN users u ON u.user_id = r.user_id
            WHERE r.facility_id = ? AND r.active_yn = 1
            ORDER BY r.created_at DESC, r.review_id DESC
            LIMIT ? OFFSET ?
            """;
        return jdbcTemplate.query(
                sql,
                ps -> {
                    ps.setLong(1, facilityId);
                    ps.setInt(2, size);
                    ps.setInt(3, page * size);
                },
                (rs, rowNum) -> {
                    Timestamp created = rs.getTimestamp("created_at");
                    return new ReviewItem(
                            rs.getLong("review_id"),
                            rs.getLong("user_id"),
                            rs.getString("full_name"),
                            rs.getLong("facility_id"),
                            rs.getLong("booking_id"),
                            rs.getInt("rating"),
                            rs.getString("review_text"),
                            created != null ? created.toLocalDateTime() : null
                    );
                }
        );
    }

    public FacilityRatingSummary getRatingSummary(Long facilityId) {
        String sql = """
            SELECT COALESCE(ROUND(AVG(rating), 2), 0) AS avg_rating, COUNT(*) AS cnt
            FROM reviews
            WHERE facility_id = ? AND active_yn = 1
            """;
        return jdbcTemplate.query(
                sql,
                ps -> ps.setLong(1, facilityId),
                rs -> rs.next()
                        ? new FacilityRatingSummary(facilityId, rs.getDouble("avg_rating"), rs.getLong("cnt"))
                        : new FacilityRatingSummary(facilityId, 0.0, 0L)
        );
    }
}
