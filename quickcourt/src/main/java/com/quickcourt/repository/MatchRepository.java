package com.quickcourt.repository;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.PreparedStatementSetter;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.sql.PreparedStatement;
import java.sql.Statement;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Repository
public class MatchRepository {

    public record MatchItem(
            Long matchId,
            Long hostUserId,
            String hostName,
            Long facilityId,
            String facilityName,
            String city,
            Long sportId,
            String sportName,
            String title,
            String description,
            LocalDateTime startTime,
            LocalDateTime endTime,
            String skillLevel,
            int maxPlayers,
            int joinedPlayers,
            BigDecimal entryFee,
            String matchStatus
    ) {}

    public record LockedMatch(
            Long matchId,
            Long hostUserId,
            String title,
            int maxPlayers,
            String matchStatus
    ) {}

    private static final String BASE_SELECT = """
        SELECT m.match_id,
               m.host_user_id,
               u.full_name AS host_name,
               m.facility_id,
               f.facility_name,
               f.city,
               m.sport_id,
               s.sport_name,
               m.title,
               m.description,
               m.start_time,
               m.end_time,
               m.skill_level,
               m.max_players,
               (SELECT COUNT(*)
                  FROM match_participants mp
                 WHERE mp.match_id = m.match_id
                   AND mp.active_yn = 1
                   AND mp.participant_status = 'JOINED') AS joined_players,
               m.entry_fee,
               m.match_status
        FROM matches m
        JOIN users u ON u.user_id = m.host_user_id
        JOIN facilities f ON f.facility_id = m.facility_id
        JOIN sports s ON s.sport_id = m.sport_id
        WHERE m.active_yn = 1
        """;

    private static final RowMapper<MatchItem> ROW_MAPPER = (rs, rowNum) -> new MatchItem(
            rs.getLong("match_id"),
            rs.getLong("host_user_id"),
            rs.getString("host_name"),
            rs.getLong("facility_id"),
            rs.getString("facility_name"),
            rs.getString("city"),
            rs.getLong("sport_id"),
            rs.getString("sport_name"),
            rs.getString("title"),
            rs.getString("description"),
            rs.getTimestamp("start_time").toLocalDateTime(),
            rs.getTimestamp("end_time").toLocalDateTime(),
            rs.getString("skill_level"),
            rs.getInt("max_players"),
            rs.getInt("joined_players"),
            rs.getBigDecimal("entry_fee"),
            rs.getString("match_status")
    );

    private final JdbcTemplate jdbcTemplate;

    public MatchRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public Long save(
            Long hostUserId,
            Long facilityId,
            Long sportId,
            String title,
            String description,
            LocalDateTime startTime,
            LocalDateTime endTime,
            String skillLevel,
            int maxPlayers,
            BigDecimal entryFee
    ) {
        String sql = """
            INSERT INTO matches (
                host_user_id, facility_id, sport_id, title, description,
                start_time, end_time, skill_level, max_players, entry_fee, match_status, active_yn
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'OPEN', 1)
            """;

        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(connection -> {
            PreparedStatement ps = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            ps.setLong(1, hostUserId);
            ps.setLong(2, facilityId);
            ps.setLong(3, sportId);
            ps.setString(4, title);
            ps.setString(5, description);
            ps.setTimestamp(6, Timestamp.valueOf(startTime));
            ps.setTimestamp(7, Timestamp.valueOf(endTime));
            ps.setString(8, skillLevel);
            ps.setInt(9, maxPlayers);
            ps.setBigDecimal(10, entryFee);
            return ps;
        }, keyHolder);

        Number key = keyHolder.getKey();
        if (key == null) {
            throw new IllegalStateException("Could not retrieve generated match ID");
        }
        return key.longValue();
    }

    public Optional<MatchItem> findById(Long matchId) {
        return jdbcTemplate.query(
                BASE_SELECT + " AND m.match_id = ?",
                ps -> ps.setLong(1, matchId),
                ROW_MAPPER
        ).stream().findFirst();
    }

    public Optional<LockedMatch> lockMatch(Long matchId) {
        String sql = """
            SELECT match_id, host_user_id, title, max_players, match_status
            FROM matches
            WHERE match_id = ? AND active_yn = 1
            FOR UPDATE
            """;
        return jdbcTemplate.query(
                sql,
                ps -> ps.setLong(1, matchId),
                (rs, rowNum) -> new LockedMatch(
                        rs.getLong("match_id"),
                        rs.getLong("host_user_id"),
                        rs.getString("title"),
                        rs.getInt("max_players"),
                        rs.getString("match_status")
                )
        ).stream().findFirst();
    }

    public List<MatchItem> discover(Long sportId, String skillLevel, String status, int page, int size) {
        StringBuilder sql = new StringBuilder(BASE_SELECT);
        List<Object> params = new ArrayList<>();
        appendFilters(sql, params, sportId, skillLevel, status);
        sql.append(" ORDER BY m.start_time ASC, m.match_id DESC LIMIT ? OFFSET ?");
        params.add(size);
        params.add(page * size);
        return jdbcTemplate.query(sql.toString(), setterFor(params), ROW_MAPPER);
    }

    public long countDiscover(Long sportId, String skillLevel, String status) {
        StringBuilder sql = new StringBuilder("SELECT COUNT(*) FROM matches m WHERE m.active_yn = 1");
        List<Object> params = new ArrayList<>();
        appendFilters(sql, params, sportId, skillLevel, status);
        Long count = jdbcTemplate.query(sql.toString(), setterFor(params), rs -> rs.next() ? rs.getLong(1) : 0L);
        return count != null ? count : 0L;
    }

    public List<MatchItem> findMyMatches(Long userId) {
        String sql = BASE_SELECT + """
             AND (
                 m.host_user_id = ?
                 OR EXISTS (
                     SELECT 1 FROM match_participants mp2
                     WHERE mp2.match_id = m.match_id
                       AND mp2.user_id = ?
                       AND mp2.active_yn = 1
                       AND mp2.participant_status = 'JOINED'
                 )
             )
             ORDER BY m.start_time DESC
            """;
        return jdbcTemplate.query(
                sql,
                ps -> {
                    ps.setLong(1, userId);
                    ps.setLong(2, userId);
                },
                ROW_MAPPER
        );
    }

    public boolean isParticipantJoined(Long matchId, Long userId) {
        String sql = """
            SELECT COUNT(*)
            FROM match_participants
            WHERE match_id = ? AND user_id = ? AND active_yn = 1 AND participant_status = 'JOINED'
            """;
        Integer count = jdbcTemplate.query(
                sql,
                ps -> {
                    ps.setLong(1, matchId);
                    ps.setLong(2, userId);
                },
                rs -> rs.next() ? rs.getInt(1) : 0
        );
        return count != null && count > 0;
    }

    public int countJoined(Long matchId) {
        String sql = """
            SELECT COUNT(*)
            FROM match_participants
            WHERE match_id = ? AND active_yn = 1 AND participant_status = 'JOINED'
            """;
        Integer count = jdbcTemplate.query(sql, ps -> ps.setLong(1, matchId), rs -> rs.next() ? rs.getInt(1) : 0);
        return count != null ? count : 0;
    }

    public void addOrRejoinParticipant(Long matchId, Long userId) {
        String sql = """
            INSERT INTO match_participants (match_id, user_id, participant_status, active_yn)
            VALUES (?, ?, 'JOINED', 1)
            ON DUPLICATE KEY UPDATE participant_status = 'JOINED', active_yn = 1, joined_at = NOW()
            """;
        jdbcTemplate.update(sql, matchId, userId);
    }

    public int cancelParticipant(Long matchId, Long userId) {
        String sql = """
            UPDATE match_participants
            SET participant_status = 'CANCELLED'
            WHERE match_id = ? AND user_id = ? AND active_yn = 1 AND participant_status = 'JOINED'
            """;
        return jdbcTemplate.update(sql, matchId, userId);
    }

    public List<Long> findJoinedUserIds(Long matchId) {
        String sql = """
            SELECT user_id
            FROM match_participants
            WHERE match_id = ? AND active_yn = 1 AND participant_status = 'JOINED'
            """;
        return jdbcTemplate.query(sql, ps -> ps.setLong(1, matchId), (rs, rowNum) -> rs.getLong("user_id"));
    }

    public record MatchParticipantContact(
            Long userId,
            String fullName,
            String email,
            String phone,
            String skillLevel,
            boolean host
    ) {}

    public List<MatchParticipantContact> findJoinedParticipants(Long matchId, Long hostUserId) {
        String sql = """
            SELECT u.user_id, u.full_name, u.email, u.phone, u.skill_level
            FROM match_participants mp
            JOIN users u ON u.user_id = mp.user_id
            WHERE mp.match_id = ?
              AND mp.active_yn = 1
              AND mp.participant_status = 'JOINED'
              AND u.active_yn = 1
            ORDER BY (u.user_id = ?) DESC, mp.joined_at ASC
            """;
        return jdbcTemplate.query(
                sql,
                ps -> {
                    ps.setLong(1, matchId);
                    ps.setLong(2, hostUserId);
                },
                (rs, rowNum) -> new MatchParticipantContact(
                        rs.getLong("user_id"),
                        rs.getString("full_name"),
                        rs.getString("email"),
                        rs.getString("phone"),
                        rs.getString("skill_level"),
                        rs.getLong("user_id") == hostUserId
                )
        );
    }

    public int updateMatchStatus(Long matchId, String status) {
        return jdbcTemplate.update(
                "UPDATE matches SET match_status = ? WHERE match_id = ? AND active_yn = 1",
                status,
                matchId
        );
    }

    private void appendFilters(
            StringBuilder sql,
            List<Object> params,
            Long sportId,
            String skillLevel,
            String status
    ) {
        if (sportId != null) {
            sql.append(" AND m.sport_id = ?");
            params.add(sportId);
        }
        if (skillLevel != null && !skillLevel.isBlank()) {
            sql.append(" AND UPPER(m.skill_level) = UPPER(?)");
            params.add(skillLevel.trim());
        }
        if (status != null && !status.isBlank()) {
            sql.append(" AND UPPER(m.match_status) = UPPER(?)");
            params.add(status.trim());
        }
    }

    private PreparedStatementSetter setterFor(List<Object> params) {
        return ps -> {
            for (int i = 0; i < params.size(); i++) {
                ps.setObject(i + 1, params.get(i));
            }
        };
    }
}
