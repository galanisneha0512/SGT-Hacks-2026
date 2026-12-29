package com.quickcourt.repository;

import com.quickcourt.model.Facility;
import com.quickcourt.model.FacilityStatus;
import com.quickcourt.model.SportInfo;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.PreparedStatementSetter;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.sql.Timestamp;
import java.sql.Types;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

@Repository
public class FacilityRepository {

    private final JdbcTemplate jdbcTemplate;

    private static final RowMapper<Facility> FACILITY_ROW_MAPPER = (rs, rowNum) -> {
        Facility f = new Facility();
        f.setFacilityId(rs.getLong("facility_id"));
        f.setOwnerId(rs.getLong("owner_id"));
        f.setFacilityName(rs.getString("facility_name"));
        f.setDescription(rs.getString("description"));
        f.setAddress(rs.getString("address"));
        f.setCity(rs.getString("city"));
        f.setState(rs.getString("state"));
        f.setPincode(rs.getString("pincode"));
        f.setLatitude(rs.getBigDecimal("latitude"));
        f.setLongitude(rs.getBigDecimal("longitude"));
        f.setContactPhone(rs.getString("contact_phone"));
        f.setApprovalStatus(FacilityStatus.valueOf(rs.getString("approval_status")));
        f.setRejectionReason(rs.getString("rejection_reason"));

        long approvedBy = rs.getLong("approved_by");
        f.setApprovedBy(rs.wasNull() ? null : approvedBy);

        Timestamp approvedAt = rs.getTimestamp("approved_at");
        f.setApprovedAt(approvedAt != null ? approvedAt.toLocalDateTime() : null);

        f.setActive(rs.getInt("active_yn") == 1);

        Timestamp createdAt = rs.getTimestamp("created_at");
        Timestamp updatedAt = rs.getTimestamp("updated_at");
        f.setCreatedAt(createdAt != null ? createdAt.toLocalDateTime() : null);
        f.setUpdatedAt(updatedAt != null ? updatedAt.toLocalDateTime() : null);
        return f;
    };

    public FacilityRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public Set<Long> findActiveSportIds(List<Long> sportIds) {
        if (sportIds == null || sportIds.isEmpty()) {
            return Collections.emptySet();
        }
        String placeholders = String.join(",", Collections.nCopies(sportIds.size(), "?"));
        String sql = "SELECT sport_id FROM sports WHERE active_yn = 1 AND sport_id IN (" + placeholders + ")";

        Set<Long> found = new HashSet<>();
        jdbcTemplate.query(sql, ps -> {
            for (int i = 0; i < sportIds.size(); i++) {
                ps.setLong(i + 1, sportIds.get(i));
            }
        }, rs -> {
            found.add(rs.getLong("sport_id"));
        });
        return found;
    }

    public Long save(Facility facility, List<Long> sportIds) {
        String sql = """
            INSERT INTO facilities (
                owner_id, facility_name, description, address, city, state, pincode,
                latitude, longitude, contact_phone, approval_status, active_yn
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
            """;

        KeyHolder keyHolder = new GeneratedKeyHolder();

        jdbcTemplate.update(connection -> {
            PreparedStatement ps = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            ps.setLong(1, facility.getOwnerId());
            ps.setString(2, facility.getFacilityName());
            ps.setString(3, facility.getDescription());
            ps.setString(4, facility.getAddress());
            ps.setString(5, facility.getCity());
            ps.setString(6, facility.getState());
            ps.setString(7, facility.getPincode());
            if (facility.getLatitude() != null) {
                ps.setBigDecimal(8, facility.getLatitude());
            } else {
                ps.setNull(8, Types.DECIMAL);
            }
            if (facility.getLongitude() != null) {
                ps.setBigDecimal(9, facility.getLongitude());
            } else {
                ps.setNull(9, Types.DECIMAL);
            }
            ps.setString(10, facility.getContactPhone());
            ps.setString(11, facility.getApprovalStatus().name());
            return ps;
        }, keyHolder);

        Number key = keyHolder.getKey();
        if (key == null) {
            throw new IllegalStateException("Could not retrieve generated facility ID");
        }

        Long facilityId = key.longValue();
        replaceFacilitySports(facilityId, sportIds);
        return facilityId;
    }

    public Optional<Facility> findById(Long facilityId) {
        String sql = """
            SELECT *
            FROM facilities
            WHERE facility_id = ? AND active_yn = 1
            """;

        List<Facility> results = jdbcTemplate.query(sql, ps -> ps.setLong(1, facilityId), FACILITY_ROW_MAPPER);
        if (results.isEmpty()) {
            return Optional.empty();
        }
        enrichSports(results);
        return Optional.of(results.get(0));
    }

    public List<Facility> findByOwnerId(Long ownerId) {
        String sql = """
            SELECT *
            FROM facilities
            WHERE owner_id = ? AND active_yn = 1
            ORDER BY created_at DESC, facility_id DESC
            """;

        List<Facility> results = jdbcTemplate.query(sql, ps -> ps.setLong(1, ownerId), FACILITY_ROW_MAPPER);
        enrichSports(results);
        return results;
    }

    public List<Facility> findByStatus(FacilityStatus status, int page, int size) {
        StringBuilder sql = new StringBuilder("SELECT * FROM facilities WHERE active_yn = 1 ");
        List<Object> params = new ArrayList<>();

        if (status != null) {
            sql.append("AND approval_status = ? ");
            params.add(status.name());
        }
        sql.append("ORDER BY created_at DESC, facility_id DESC LIMIT ? OFFSET ?");
        params.add(size);
        params.add(page * size);

        List<Facility> results = jdbcTemplate.query(sql.toString(), setterFor(params), FACILITY_ROW_MAPPER);
        enrichSports(results);
        return results;
    }

    public long countByStatus(FacilityStatus status) {
        StringBuilder sql = new StringBuilder("SELECT COUNT(*) FROM facilities WHERE active_yn = 1 ");
        List<Object> params = new ArrayList<>();

        if (status != null) {
            sql.append("AND approval_status = ?");
            params.add(status.name());
        }

        Long count = jdbcTemplate.query(
                sql.toString(),
                setterFor(params),
                rs -> rs.next() ? rs.getLong(1) : 0L
        );
        return count != null ? count : 0L;
    }

    public List<Facility> searchApproved(
            String query,
            String city,
            String sport,
            Long sportId,
            java.math.BigDecimal minPrice,
            java.math.BigDecimal maxPrice,
            int page,
            int size
    ) {
        StringBuilder sql = new StringBuilder("SELECT f.* FROM facilities f ");
        List<Object> params = new ArrayList<>();
        appendDiscoveryFilters(sql, params, query, city, sport, sportId, minPrice, maxPrice);

        sql.append("ORDER BY f.created_at DESC, f.facility_id DESC LIMIT ? OFFSET ?");
        params.add(size);
        params.add(page * size);

        List<Facility> results = jdbcTemplate.query(sql.toString(), setterFor(params), FACILITY_ROW_MAPPER);
        enrichSports(results);
        return results;
    }

    public long countApproved(
            String query,
            String city,
            String sport,
            Long sportId,
            java.math.BigDecimal minPrice,
            java.math.BigDecimal maxPrice
    ) {
        StringBuilder sql = new StringBuilder("SELECT COUNT(*) FROM facilities f ");
        List<Object> params = new ArrayList<>();
        appendDiscoveryFilters(sql, params, query, city, sport, sportId, minPrice, maxPrice);

        Long count = jdbcTemplate.query(
                sql.toString(),
                setterFor(params),
                rs -> rs.next() ? rs.getLong(1) : 0L
        );
        return count != null ? count : 0L;
    }

    public void update(Facility facility, List<Long> sportIds) {
        String sql = """
            UPDATE facilities
            SET facility_name = ?,
                description = ?,
                address = ?,
                city = ?,
                state = ?,
                pincode = ?,
                latitude = ?,
                longitude = ?,
                contact_phone = ?,
                approval_status = ?,
                rejection_reason = ?
            WHERE facility_id = ? AND active_yn = 1
            """;

        jdbcTemplate.update(
                sql,
                facility.getFacilityName(),
                facility.getDescription(),
                facility.getAddress(),
                facility.getCity(),
                facility.getState(),
                facility.getPincode(),
                facility.getLatitude(),
                facility.getLongitude(),
                facility.getContactPhone(),
                facility.getApprovalStatus().name(),
                facility.getRejectionReason(),
                facility.getFacilityId()
        );

        replaceFacilitySports(facility.getFacilityId(), sportIds);
    }

    public int updateApprovalStatus(
            Long facilityId,
            FacilityStatus status,
            String rejectionReason,
            Long approvedBy
    ) {
        String sql = """
            UPDATE facilities
            SET approval_status = ?,
                rejection_reason = ?,
                approved_by = ?,
                approved_at = ?
            WHERE facility_id = ? AND active_yn = 1
            """;

        return jdbcTemplate.update(
                sql,
                status.name(),
                rejectionReason,
                approvedBy,
                Timestamp.valueOf(LocalDateTime.now()),
                facilityId
        );
    }

    public int softDelete(Long facilityId) {
        String sql = """
            UPDATE facilities
            SET active_yn = 0,
                approval_status = 'INACTIVE'
            WHERE facility_id = ? AND active_yn = 1
            """;

        return jdbcTemplate.update(sql, facilityId);
    }

    private void appendDiscoveryFilters(
            StringBuilder sql,
            List<Object> params,
            String query,
            String city,
            String sport,
            Long sportId,
            java.math.BigDecimal minPrice,
            java.math.BigDecimal maxPrice
    ) {
        sql.append("WHERE f.active_yn = 1 AND f.approval_status = ? ");
        params.add(FacilityStatus.APPROVED.name());

        if (query != null && !query.isBlank()) {
            String pattern = "%" + query.trim().toLowerCase() + "%";
            sql.append("AND (LOWER(f.facility_name) LIKE ? OR LOWER(f.address) LIKE ? OR LOWER(f.city) LIKE ?) ");
            params.add(pattern);
            params.add(pattern);
            params.add(pattern);
        }

        if (city != null && !city.isBlank()) {
            sql.append("AND LOWER(f.city) = LOWER(?) ");
            params.add(city.trim());
        }

        if (sportId != null) {
            sql.append("""
                AND EXISTS (
                    SELECT 1
                    FROM facility_sports fs
                    JOIN sports s ON s.sport_id = fs.sport_id
                    WHERE fs.facility_id = f.facility_id
                      AND fs.active_yn = 1
                      AND s.active_yn = 1
                      AND fs.sport_id = ?
                )
                """);
            params.add(sportId);
        } else if (sport != null && !sport.isBlank()) {
            sql.append("""
                AND EXISTS (
                    SELECT 1
                    FROM facility_sports fs
                    JOIN sports s ON s.sport_id = fs.sport_id
                    WHERE fs.facility_id = f.facility_id
                      AND fs.active_yn = 1
                      AND s.active_yn = 1
                      AND LOWER(s.sport_name) = LOWER(?)
                )
                """);
            params.add(sport.trim());
        }

        if (minPrice != null || maxPrice != null) {
            sql.append("""
                AND EXISTS (
                    SELECT 1
                    FROM courts c
                    WHERE c.facility_id = f.facility_id
                      AND c.active_yn = 1
                """);
            if (minPrice != null) {
                sql.append(" AND c.price_per_slot >= ?");
                params.add(minPrice);
            }
            if (maxPrice != null) {
                sql.append(" AND c.price_per_slot <= ?");
                params.add(maxPrice);
            }
            sql.append(") ");
        }
    }

    private void replaceFacilitySports(Long facilityId, List<Long> sportIds) {
        jdbcTemplate.update(
                "UPDATE facility_sports SET active_yn = 0 WHERE facility_id = ?",
                facilityId
        );

        if (sportIds != null && !sportIds.isEmpty()) {
            String upsertSql = """
                INSERT INTO facility_sports (facility_id, sport_id, active_yn)
                VALUES (?, ?, 1)
                ON DUPLICATE KEY UPDATE active_yn = 1
                """;

            jdbcTemplate.batchUpdate(
                    upsertSql,
                    sportIds,
                    sportIds.size(),
                    (ps, sportId) -> {
                        ps.setLong(1, facilityId);
                        ps.setLong(2, sportId);
                    }
            );
        }
    }

    private void enrichSports(List<Facility> facilities) {
        if (facilities.isEmpty()) {
            return;
        }

        Map<Long, Facility> byId = new LinkedHashMap<>();
        for (Facility f : facilities) {
            f.setSports(new ArrayList<>());
            byId.put(f.getFacilityId(), f);
        }

        List<Long> ids = new ArrayList<>(byId.keySet());
        String placeholders = String.join(",", Collections.nCopies(ids.size(), "?"));
        String sql = """
            SELECT fs.facility_id, s.sport_id, s.sport_name
            FROM facility_sports fs
            JOIN sports s ON s.sport_id = fs.sport_id
            WHERE fs.active_yn = 1
              AND s.active_yn = 1
              AND fs.facility_id IN (""" + placeholders + """
            )
            ORDER BY s.sport_name
            """;

        jdbcTemplate.query(sql, ps -> {
            for (int i = 0; i < ids.size(); i++) {
                ps.setLong(i + 1, ids.get(i));
            }
        }, rs -> {
            Facility f = byId.get(rs.getLong("facility_id"));
            if (f != null) {
                f.getSports().add(new SportInfo(
                        rs.getLong("sport_id"),
                        rs.getString("sport_name")
                ));
            }
        });

        String priceSql = """
            SELECT facility_id, MIN(price_per_slot) AS min_price
            FROM courts
            WHERE active_yn = 1
              AND facility_id IN (""" + placeholders + """
            )
            GROUP BY facility_id
            """;

        jdbcTemplate.query(priceSql, ps -> {
            for (int i = 0; i < ids.size(); i++) {
                ps.setLong(i + 1, ids.get(i));
            }
        }, rs -> {
            Facility f = byId.get(rs.getLong("facility_id"));
            if (f != null) {
                f.setStartingPrice(rs.getBigDecimal("min_price"));
            }
        });

        String ratingSql = """
            SELECT facility_id, ROUND(AVG(rating), 2) AS avg_rating, COUNT(*) AS review_count
            FROM reviews
            WHERE active_yn = 1
              AND facility_id IN (""" + placeholders + """
            )
            GROUP BY facility_id
            """;

        jdbcTemplate.query(ratingSql, ps -> {
            for (int i = 0; i < ids.size(); i++) {
                ps.setLong(i + 1, ids.get(i));
            }
        }, rs -> {
            Facility f = byId.get(rs.getLong("facility_id"));
            if (f != null) {
                f.setAverageRating(rs.getDouble("avg_rating"));
                f.setReviewCount(rs.getLong("review_count"));
            }
        });

        String imageSql = """
            SELECT facility_id, image_url
            FROM facility_images
            WHERE active_yn = 1
              AND facility_id IN (""" + placeholders + """
            )
            ORDER BY is_cover DESC, display_order ASC, image_id ASC
            """;

        try {
            jdbcTemplate.query(imageSql, ps -> {
                for (int i = 0; i < ids.size(); i++) {
                    ps.setLong(i + 1, ids.get(i));
                }
            }, rs -> {
                Facility f = byId.get(rs.getLong("facility_id"));
                if (f != null && f.getCoverImageUrl() == null) {
                    f.setCoverImageUrl(rs.getString("image_url"));
                }
            });
        } catch (org.springframework.dao.DataAccessException ignored) {
            // Gracefully skip if facility_images table is not present in a minimal DB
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
