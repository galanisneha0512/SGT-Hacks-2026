package com.quickcourt.repository;

import com.quickcourt.model.Booking;
import com.quickcourt.model.BookingStatus;
import com.quickcourt.model.PaymentStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.PreparedStatementSetter;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.sql.PreparedStatement;
import java.sql.Statement;
import java.sql.Time;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Repository
public class BookingRepository {

    public record LockedCourtInfo(
            Long courtId,
            Long facilityId,
            String facilityName,
            Long facilityOwnerId,
            String approvalStatus,
            String courtName,
            BigDecimal pricePerSlot,
            int slotDurationMinutes,
            LocalTime opensAt,
            LocalTime closesAt
    ) {}

    private static final String BASE_SELECT = """
        SELECT b.*,
               u.full_name,
               c.court_name,
               c.facility_id,
               f.facility_name,
               f.owner_id AS facility_owner_id
        FROM bookings b
        JOIN users u ON u.user_id = b.user_id
        JOIN courts c ON c.court_id = b.court_id
        JOIN facilities f ON f.facility_id = c.facility_id
        """;

    private static final RowMapper<Booking> BOOKING_ROW_MAPPER = (rs, rowNum) -> {
        Booking b = new Booking();
        b.setBookingId(rs.getLong("booking_id"));
        b.setBookingReference(rs.getString("booking_reference"));
        b.setUserId(rs.getLong("user_id"));
        b.setUserName(rs.getString("full_name"));
        b.setFacilityId(rs.getLong("facility_id"));
        b.setFacilityName(rs.getString("facility_name"));
        b.setFacilityOwnerId(rs.getLong("facility_owner_id"));
        b.setCourtId(rs.getLong("court_id"));
        b.setCourtName(rs.getString("court_name"));
        b.setStartTime(rs.getTimestamp("start_time").toLocalDateTime());
        b.setEndTime(rs.getTimestamp("end_time").toLocalDateTime());
        b.setSlotDurationMinutes(rs.getInt("slot_duration_minutes"));
        b.setBaseAmount(rs.getBigDecimal("base_amount"));
        b.setDiscountAmount(rs.getBigDecimal("discount_amount"));
        b.setFinalAmount(rs.getBigDecimal("final_amount"));
        b.setBookingStatus(BookingStatus.valueOf(rs.getString("booking_status")));
        b.setPaymentStatus(PaymentStatus.valueOf(rs.getString("payment_status")));
        b.setCancellationReason(rs.getString("cancellation_reason"));

        Timestamp cancelled = rs.getTimestamp("cancelled_at");
        b.setCancelledAt(cancelled != null ? cancelled.toLocalDateTime() : null);
        Timestamp created = rs.getTimestamp("created_at");
        Timestamp updated = rs.getTimestamp("updated_at");
        b.setCreatedAt(created != null ? created.toLocalDateTime() : null);
        b.setUpdatedAt(updated != null ? updated.toLocalDateTime() : null);
        return b;
    };

    private final JdbcTemplate jdbcTemplate;

    public BookingRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    /**
     * Pessimistic row lock on the court row inside a transaction.
     * Serializes concurrent bookings for the same court to eliminate double-booking races.
     */
    public Optional<LockedCourtInfo> lockCourtForBooking(Long courtId) {
        String sql = """
            SELECT c.court_id,
                   c.facility_id,
                   f.facility_name,
                   f.owner_id AS facility_owner_id,
                   f.approval_status,
                   c.court_name,
                   c.price_per_slot,
                   c.slot_duration_minutes,
                   c.opens_at,
                   c.closes_at
            FROM courts c
            JOIN facilities f ON f.facility_id = c.facility_id
            WHERE c.court_id = ?
              AND c.active_yn = 1
              AND f.active_yn = 1
            FOR UPDATE
            """;

        return jdbcTemplate.query(
                sql,
                ps -> ps.setLong(1, courtId),
                (rs, rowNum) -> {
                    Time opens = rs.getTime("opens_at");
                    Time closes = rs.getTime("closes_at");
                    return new LockedCourtInfo(
                            rs.getLong("court_id"),
                            rs.getLong("facility_id"),
                            rs.getString("facility_name"),
                            rs.getLong("facility_owner_id"),
                            rs.getString("approval_status"),
                            rs.getString("court_name"),
                            rs.getBigDecimal("price_per_slot"),
                            rs.getInt("slot_duration_minutes"),
                            opens != null ? opens.toLocalTime() : null,
                            closes != null ? closes.toLocalTime() : null
                    );
                }
        ).stream().findFirst();
    }

    // Only CONFIRMED/COMPLETED bookings permanently lock a slot.
    // PENDING (unpaid) bookings remain visible to other users until someone completes payment.
    public boolean hasOverlappingConfirmedBooking(
            Long courtId,
            LocalDateTime startTime,
            LocalDateTime endTime,
            Long excludeBookingId
    ) {
        StringBuilder sql = new StringBuilder("""
            SELECT COUNT(*)
            FROM bookings
            WHERE court_id = ?
              AND active_yn = 1
              AND booking_status IN ('CONFIRMED', 'COMPLETED')
              AND start_time < ?
              AND end_time > ?
            """);
        if (excludeBookingId != null) {
            sql.append(" AND booking_id <> ?");
        }

        Integer count = jdbcTemplate.query(
                sql.toString(),
                ps -> {
                    ps.setLong(1, courtId);
                    ps.setTimestamp(2, Timestamp.valueOf(endTime));
                    ps.setTimestamp(3, Timestamp.valueOf(startTime));
                    if (excludeBookingId != null) {
                        ps.setLong(4, excludeBookingId);
                    }
                },
                rs -> rs.next() ? rs.getInt(1) : 0
        );
        return count != null && count > 0;
    }

    public Optional<Booking> findActivePendingForUserSlot(
            Long userId,
            Long courtId,
            LocalDateTime startTime,
            LocalDateTime endTime,
            int holdMinutes
    ) {
        String sql = BASE_SELECT + """
             WHERE b.active_yn = 1
               AND b.booking_status = 'PENDING'
               AND b.user_id = ?
               AND b.court_id = ?
               AND b.start_time = ?
               AND b.end_time = ?
               AND b.created_at >= ?
             ORDER BY b.booking_id DESC
             LIMIT 1
            """;
        LocalDateTime cutoff = LocalDateTime.now().minusMinutes(holdMinutes);
        return jdbcTemplate.query(
                sql,
                ps -> {
                    ps.setLong(1, userId);
                    ps.setLong(2, courtId);
                    ps.setTimestamp(3, Timestamp.valueOf(startTime));
                    ps.setTimestamp(4, Timestamp.valueOf(endTime));
                    ps.setTimestamp(5, Timestamp.valueOf(cutoff));
                },
                BOOKING_ROW_MAPPER
        ).stream().findFirst();
    }

    public int expireOtherPendingOverlaps(
            Long courtId,
            LocalDateTime startTime,
            LocalDateTime endTime,
            Long winnerBookingId
    ) {
        String sql = """
            UPDATE bookings
            SET booking_status = 'EXPIRED',
                cancellation_reason = 'Slot booked by another player who completed payment first'
            WHERE court_id = ?
              AND booking_id <> ?
              AND active_yn = 1
              AND booking_status = 'PENDING'
              AND start_time < ?
              AND end_time > ?
            """;
        return jdbcTemplate.update(
                sql,
                courtId,
                winnerBookingId,
                Timestamp.valueOf(endTime),
                Timestamp.valueOf(startTime)
        );
    }

    public int expireStalePendingBookings(int holdMinutes) {
        String sql = """
            UPDATE bookings
            SET booking_status = 'EXPIRED',
                cancellation_reason = 'Payment window expired'
            WHERE active_yn = 1
              AND booking_status = 'PENDING'
              AND created_at < ?
            """;
        return jdbcTemplate.update(sql, Timestamp.valueOf(LocalDateTime.now().minusMinutes(holdMinutes)));
    }

    public int completePastConfirmedBookings() {
        String sql = """
            UPDATE bookings
            SET booking_status = 'COMPLETED'
            WHERE active_yn = 1
              AND booking_status = 'CONFIRMED'
              AND end_time <= ?
            """;
        return jdbcTemplate.update(sql, Timestamp.valueOf(LocalDateTime.now()));
    }

    public Long save(Booking booking) {
        String sql = """
            INSERT INTO bookings (
                booking_reference, user_id, court_id, start_time, end_time,
                slot_duration_minutes, base_amount, discount_amount, final_amount,
                booking_status, payment_status, active_yn
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
            """;

        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(connection -> {
            PreparedStatement ps = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            ps.setString(1, booking.getBookingReference());
            ps.setLong(2, booking.getUserId());
            ps.setLong(3, booking.getCourtId());
            ps.setTimestamp(4, Timestamp.valueOf(booking.getStartTime()));
            ps.setTimestamp(5, Timestamp.valueOf(booking.getEndTime()));
            ps.setInt(6, booking.getSlotDurationMinutes());
            ps.setBigDecimal(7, booking.getBaseAmount());
            ps.setBigDecimal(8, booking.getDiscountAmount());
            ps.setBigDecimal(9, booking.getFinalAmount());
            ps.setString(10, booking.getBookingStatus().name());
            ps.setString(11, booking.getPaymentStatus().name());
            return ps;
        }, keyHolder);

        Number key = keyHolder.getKey();
        if (key == null) {
            throw new IllegalStateException("Could not retrieve generated booking ID");
        }
        return key.longValue();
    }

    public Optional<Booking> findById(Long bookingId) {
        String sql = BASE_SELECT + " WHERE b.booking_id = ? AND b.active_yn = 1";
        return jdbcTemplate.query(sql, ps -> ps.setLong(1, bookingId), BOOKING_ROW_MAPPER)
                .stream()
                .findFirst();
    }

    public Optional<Booking> findByIdForUpdate(Long bookingId) {
        String sql = BASE_SELECT + " WHERE b.booking_id = ? AND b.active_yn = 1 FOR UPDATE";
        return jdbcTemplate.query(sql, ps -> ps.setLong(1, bookingId), BOOKING_ROW_MAPPER)
                .stream()
                .findFirst();
    }

    public List<Booking> findByUserId(Long userId, BookingStatus status, int page, int size) {
        StringBuilder sql = new StringBuilder(BASE_SELECT)
                .append(" WHERE b.active_yn = 1 AND b.user_id = ? ");
        List<Object> params = new ArrayList<>();
        params.add(userId);
        if (status != null) {
            sql.append("AND b.booking_status = ? ");
            params.add(status.name());
        }
        sql.append("ORDER BY b.start_time DESC, b.booking_id DESC LIMIT ? OFFSET ?");
        params.add(size);
        params.add(page * size);
        return jdbcTemplate.query(sql.toString(), setterFor(params), BOOKING_ROW_MAPPER);
    }

    public long countByUserId(Long userId, BookingStatus status) {
        StringBuilder sql = new StringBuilder(
                "SELECT COUNT(*) FROM bookings b WHERE b.active_yn = 1 AND b.user_id = ? "
        );
        List<Object> params = new ArrayList<>();
        params.add(userId);
        if (status != null) {
            sql.append("AND b.booking_status = ?");
            params.add(status.name());
        }
        Long count = jdbcTemplate.query(sql.toString(), setterFor(params), rs -> rs.next() ? rs.getLong(1) : 0L);
        return count != null ? count : 0L;
    }

    public List<Booking> findByOwnerId(Long ownerId, Long facilityId, BookingStatus status, int page, int size) {
        StringBuilder sql = new StringBuilder(BASE_SELECT)
                .append(" WHERE b.active_yn = 1 AND f.owner_id = ? ");
        List<Object> params = new ArrayList<>();
        params.add(ownerId);
        if (facilityId != null) {
            sql.append("AND c.facility_id = ? ");
            params.add(facilityId);
        }
        if (status != null) {
            sql.append("AND b.booking_status = ? ");
            params.add(status.name());
        }
        sql.append("ORDER BY b.start_time DESC, b.booking_id DESC LIMIT ? OFFSET ?");
        params.add(size);
        params.add(page * size);
        return jdbcTemplate.query(sql.toString(), setterFor(params), BOOKING_ROW_MAPPER);
    }

    public long countByOwnerId(Long ownerId, Long facilityId, BookingStatus status) {
        StringBuilder sql = new StringBuilder("""
            SELECT COUNT(*)
            FROM bookings b
            JOIN courts c ON c.court_id = b.court_id
            JOIN facilities f ON f.facility_id = c.facility_id
            WHERE b.active_yn = 1 AND f.owner_id = ?
            """);
        List<Object> params = new ArrayList<>();
        params.add(ownerId);
        if (facilityId != null) {
            sql.append(" AND c.facility_id = ?");
            params.add(facilityId);
        }
        if (status != null) {
            sql.append(" AND b.booking_status = ?");
            params.add(status.name());
        }
        Long count = jdbcTemplate.query(sql.toString(), setterFor(params), rs -> rs.next() ? rs.getLong(1) : 0L);
        return count != null ? count : 0L;
    }

    public List<Booking> findAll(BookingStatus status, int page, int size) {
        StringBuilder sql = new StringBuilder(BASE_SELECT).append(" WHERE b.active_yn = 1 ");
        List<Object> params = new ArrayList<>();
        if (status != null) {
            sql.append("AND b.booking_status = ? ");
            params.add(status.name());
        }
        sql.append("ORDER BY b.created_at DESC, b.booking_id DESC LIMIT ? OFFSET ?");
        params.add(size);
        params.add(page * size);
        return jdbcTemplate.query(sql.toString(), setterFor(params), BOOKING_ROW_MAPPER);
    }

    public long countAll(BookingStatus status) {
        StringBuilder sql = new StringBuilder("SELECT COUNT(*) FROM bookings b WHERE b.active_yn = 1 ");
        List<Object> params = new ArrayList<>();
        if (status != null) {
            sql.append("AND b.booking_status = ?");
            params.add(status.name());
        }
        Long count = jdbcTemplate.query(sql.toString(), setterFor(params), rs -> rs.next() ? rs.getLong(1) : 0L);
        return count != null ? count : 0L;
    }

    public int updateStatuses(Long bookingId, BookingStatus bookingStatus, PaymentStatus paymentStatus) {
        String sql = """
            UPDATE bookings
            SET booking_status = ?,
                payment_status = ?
            WHERE booking_id = ? AND active_yn = 1
            """;
        return jdbcTemplate.update(sql, bookingStatus.name(), paymentStatus.name(), bookingId);
    }

    public int cancelBooking(Long bookingId, PaymentStatus paymentStatus, String reason) {
        String sql = """
            UPDATE bookings
            SET booking_status = 'CANCELLED',
                payment_status = ?,
                cancellation_reason = ?,
                cancelled_at = ?
            WHERE booking_id = ? AND active_yn = 1
            """;
        return jdbcTemplate.update(
                sql,
                paymentStatus.name(),
                reason,
                Timestamp.valueOf(LocalDateTime.now()),
                bookingId
        );
    }

    private PreparedStatementSetter setterFor(List<Object> params) {
        return ps -> {
            for (int i = 0; i < params.size(); i++) {
                ps.setObject(i + 1, params.get(i));
            }
        };
    }
}
