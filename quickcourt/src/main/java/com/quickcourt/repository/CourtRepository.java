package com.quickcourt.repository;

import com.quickcourt.model.Court;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.sql.Time;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public class CourtRepository {

    public record TimeRange(LocalDateTime startTime, LocalDateTime endTime) {}

    private final JdbcTemplate jdbcTemplate;

    private static final RowMapper<Court> COURT_ROW_MAPPER = (rs, rowNum) -> {
        Court c = new Court();
        c.setCourtId(rs.getLong("court_id"));
        c.setFacilityId(rs.getLong("facility_id"));
        c.setCourtName(rs.getString("court_name"));
        c.setPricePerSlot(rs.getBigDecimal("price_per_slot"));
        c.setSlotDurationMinutes(rs.getInt("slot_duration_minutes"));
        Time opens = rs.getTime("opens_at");
        Time closes = rs.getTime("closes_at");
        c.setOpensAt(opens != null ? opens.toLocalTime() : null);
        c.setClosesAt(closes != null ? closes.toLocalTime() : null);
        c.setActive(rs.getInt("active_yn") == 1);
        Timestamp created = rs.getTimestamp("created_at");
        Timestamp updated = rs.getTimestamp("updated_at");
        c.setCreatedAt(created != null ? created.toLocalDateTime() : null);
        c.setUpdatedAt(updated != null ? updated.toLocalDateTime() : null);
        return c;
    };

    public CourtRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public Long save(Court court) {
        String sql = """
            INSERT INTO courts (
                facility_id, court_name, price_per_slot, slot_duration_minutes,
                opens_at, closes_at, active_yn
            ) VALUES (?, ?, ?, ?, ?, ?, 1)
            """;

        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(connection -> {
            PreparedStatement ps = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            ps.setLong(1, court.getFacilityId());
            ps.setString(2, court.getCourtName());
            ps.setBigDecimal(3, court.getPricePerSlot());
            ps.setInt(4, court.getSlotDurationMinutes());
            ps.setTime(5, Time.valueOf(court.getOpensAt()));
            ps.setTime(6, Time.valueOf(court.getClosesAt()));
            return ps;
        }, keyHolder);

        Number key = keyHolder.getKey();
        if (key == null) {
            throw new IllegalStateException("Could not retrieve generated court ID");
        }
        return key.longValue();
    }

    public Optional<Court> findById(Long courtId) {
        String sql = "SELECT * FROM courts WHERE court_id = ? AND active_yn = 1";
        List<Court> rows = jdbcTemplate.query(sql, ps -> ps.setLong(1, courtId), COURT_ROW_MAPPER);
        return rows.stream().findFirst();
    }

    public List<Court> findByFacilityId(Long facilityId) {
        String sql = """
            SELECT *
            FROM courts
            WHERE facility_id = ? AND active_yn = 1
            ORDER BY court_name, court_id
            """;
        return jdbcTemplate.query(sql, ps -> ps.setLong(1, facilityId), COURT_ROW_MAPPER);
    }

    public int update(Court court) {
        String sql = """
            UPDATE courts
            SET court_name = ?,
                price_per_slot = ?,
                slot_duration_minutes = ?,
                opens_at = ?,
                closes_at = ?
            WHERE court_id = ? AND active_yn = 1
            """;
        return jdbcTemplate.update(
                sql,
                court.getCourtName(),
                court.getPricePerSlot(),
                court.getSlotDurationMinutes(),
                Time.valueOf(court.getOpensAt()),
                Time.valueOf(court.getClosesAt()),
                court.getCourtId()
        );
    }

    public int softDelete(Long courtId) {
        String sql = "UPDATE courts SET active_yn = 0 WHERE court_id = ? AND active_yn = 1";
        return jdbcTemplate.update(sql, courtId);
    }

    // Confirmed/completed bookings overlapping [rangeStart, rangeEnd).
    // Pending (unpaid) holds stay visible to other users until payment completes.
    public List<TimeRange> findBookedRanges(
            Long courtId,
            LocalDateTime rangeStart,
            LocalDateTime rangeEnd
    ) {
        String sql = """
            SELECT start_time, end_time
            FROM bookings
            WHERE court_id = ?
              AND active_yn = 1
              AND booking_status IN ('CONFIRMED', 'COMPLETED')
              AND start_time < ?
              AND end_time > ?
            ORDER BY start_time
            """;
        return jdbcTemplate.query(
                sql,
                ps -> {
                    ps.setLong(1, courtId);
                    ps.setTimestamp(2, Timestamp.valueOf(rangeEnd));
                    ps.setTimestamp(3, Timestamp.valueOf(rangeStart));
                },
                (rs, rowNum) -> new TimeRange(
                        rs.getTimestamp("start_time").toLocalDateTime(),
                        rs.getTimestamp("end_time").toLocalDateTime()
                )
        );
    }
}