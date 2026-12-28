package com.quickcourt.repository;

import com.quickcourt.model.CourtBlock;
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
public class CourtBlockRepository {

    private final JdbcTemplate jdbcTemplate;

    private static final RowMapper<CourtBlock> ROW_MAPPER = (rs, rowNum) -> {
        CourtBlock b = new CourtBlock();
        b.setBlockId(rs.getLong("block_id"));
        b.setCourtId(rs.getLong("court_id"));
        b.setStartTime(rs.getTimestamp("start_time").toLocalDateTime());
        b.setEndTime(rs.getTimestamp("end_time").toLocalDateTime());
        b.setReason(rs.getString("reason"));
        b.setCreatedBy(rs.getLong("created_by"));
        b.setActive(rs.getInt("active_yn") == 1);
        Timestamp created = rs.getTimestamp("created_at");
        b.setCreatedAt(created != null ? created.toLocalDateTime() : null);
        return b;
    };

    public CourtBlockRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public Long save(CourtBlock block) {
        String sql = """
            INSERT INTO court_blocks (court_id, start_time, end_time, reason, created_by, active_yn)
            VALUES (?, ?, ?, ?, ?, 1)
            """;

        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(connection -> {
            PreparedStatement ps = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            ps.setLong(1, block.getCourtId());
            ps.setTimestamp(2, Timestamp.valueOf(block.getStartTime()));
            ps.setTimestamp(3, Timestamp.valueOf(block.getEndTime()));
            ps.setString(4, block.getReason());
            ps.setLong(5, block.getCreatedBy());
            return ps;
        }, keyHolder);

        Number key = keyHolder.getKey();
        if (key == null) {
            throw new IllegalStateException("Could not retrieve generated block ID");
        }
        return key.longValue();
    }

    public Optional<CourtBlock> findById(Long blockId) {
        String sql = "SELECT * FROM court_blocks WHERE block_id = ? AND active_yn = 1";
        return jdbcTemplate.query(sql, ps -> ps.setLong(1, blockId), ROW_MAPPER)
                .stream()
                .findFirst();
    }

    public List<CourtBlock> findOverlapping(
            Long courtId,
            LocalDateTime rangeStart,
            LocalDateTime rangeEnd
    ) {
        String sql = """
            SELECT *
            FROM court_blocks
            WHERE court_id = ?
              AND active_yn = 1
              AND start_time < ?
              AND end_time > ?
            ORDER BY start_time
            """;
        return jdbcTemplate.query(sql, ps -> {
            ps.setLong(1, courtId);
            ps.setTimestamp(2, Timestamp.valueOf(rangeEnd));
            ps.setTimestamp(3, Timestamp.valueOf(rangeStart));
        }, ROW_MAPPER);
    }

    public boolean existsOverlap(Long courtId, LocalDateTime startTime, LocalDateTime endTime) {
        String sql = """
            SELECT COUNT(*)
            FROM court_blocks
            WHERE court_id = ?
              AND active_yn = 1
              AND start_time < ?
              AND end_time > ?
            """;
        Integer count = jdbcTemplate.query(sql, ps -> {
            ps.setLong(1, courtId);
            ps.setTimestamp(2, Timestamp.valueOf(endTime));
            ps.setTimestamp(3, Timestamp.valueOf(startTime));
        }, rs -> rs.next() ? rs.getInt(1) : 0);
        return count != null && count > 0;
    }

    public int softDelete(Long blockId) {
        String sql = "UPDATE court_blocks SET active_yn = 0 WHERE block_id = ? AND active_yn = 1";
        return jdbcTemplate.update(sql, blockId);
    }
}