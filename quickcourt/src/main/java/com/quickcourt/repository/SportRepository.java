package com.quickcourt.repository;

import com.quickcourt.dto.SportResponse;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public class SportRepository {

    private final JdbcTemplate jdbcTemplate;

    public SportRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<SportResponse> findAllActive() {
        String sql = """
            SELECT sport_id, sport_name, description
            FROM sports
            WHERE active_yn = 1
            ORDER BY sport_name
            """;

        return jdbcTemplate.query(
                sql,
                (rs, rowNum) -> new SportResponse(
                        rs.getLong("sport_id"),
                        rs.getString("sport_name"),
                        rs.getString("description")
                )
        );
    }
}
