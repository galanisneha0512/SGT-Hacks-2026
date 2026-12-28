package com.quickcourt.repository;

import com.quickcourt.model.CourtHour;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import java.sql.Time;
import java.sql.Types;
import java.util.List;
import java.util.Optional;

@Repository
public class CourtHourRepository {

    private final JdbcTemplate jdbcTemplate;

    private static final RowMapper<CourtHour> ROW_MAPPER = (rs, rowNum) -> {
        CourtHour h = new CourtHour();
        h.setCourtHoursId(rs.getLong("court_hours_id"));
        h.setCourtId(rs.getLong("court_id"));
        h.setDayOfWeek(rs.getInt("day_of_week"));
        Time opens = rs.getTime("opens_at");
        Time closes = rs.getTime("closes_at");
        h.setOpensAt(opens != null ? opens.toLocalTime() : null);
        h.setClosesAt(closes != null ? closes.toLocalTime() : null);
        h.setClosed(rs.getInt("is_closed") == 1);
        return h;
    };

    public CourtHourRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<CourtHour> findByCourtId(Long courtId) {
        String sql = """
            SELECT *
            FROM court_hours
            WHERE court_id = ? AND active_yn = 1
            ORDER BY day_of_week
            """;
        return jdbcTemplate.query(sql, ps -> ps.setLong(1, courtId), ROW_MAPPER);
    }

    public Optional<CourtHour> findByCourtIdAndDay(Long courtId, int dayOfWeek) {
        String sql = """
            SELECT *
            FROM court_hours
            WHERE court_id = ? AND day_of_week = ? AND active_yn = 1
            """;
        return jdbcTemplate.query(
                sql,
                ps -> {
                    ps.setLong(1, courtId);
                    ps.setInt(2, dayOfWeek);
                },
                ROW_MAPPER
        ).stream().findFirst();
    }

    public void upsertHours(Long courtId, List<CourtHour> hours) {
        String sql = """
            INSERT INTO court_hours (
                court_id, day_of_week, opens_at, closes_at, is_closed, active_yn
            ) VALUES (?, ?, ?, ?, ?, 1)
            ON DUPLICATE KEY UPDATE
                opens_at = VALUES(opens_at),
                closes_at = VALUES(closes_at),
                is_closed = VALUES(is_closed),
                active_yn = 1
            """;

        jdbcTemplate.batchUpdate(sql, hours, hours.size(), (ps, h) -> {
            ps.setLong(1, courtId);
            ps.setInt(2, h.getDayOfWeek());
            if (h.isClosed() || h.getOpensAt() == null) {
                ps.setNull(3, Types.TIME);
            } else {
                ps.setTime(3, Time.valueOf(h.getOpensAt()));
            }
            if (h.isClosed() || h.getClosesAt() == null) {
                ps.setNull(4, Types.TIME);
            } else {
                ps.setTime(4, Time.valueOf(h.getClosesAt()));
            }
            ps.setInt(5, h.isClosed() ? 1 : 0);
        });
    }
}