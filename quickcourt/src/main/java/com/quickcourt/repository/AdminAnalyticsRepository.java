package com.quickcourt.repository;

import com.quickcourt.dto.AdminAnalyticsResponse;
import com.quickcourt.dto.AdminAnalyticsResponse.BookingStats;
import com.quickcourt.dto.AdminAnalyticsResponse.FacilityStats;
import com.quickcourt.dto.AdminAnalyticsResponse.MonthlyMetric;
import com.quickcourt.dto.AdminAnalyticsResponse.RevenueStats;
import com.quickcourt.dto.AdminAnalyticsResponse.SportMetric;
import com.quickcourt.dto.AdminAnalyticsResponse.TopFacilityMetric;
import com.quickcourt.dto.AdminAnalyticsResponse.UserStats;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;

@Repository
public class AdminAnalyticsRepository {

    private final JdbcTemplate jdbcTemplate;

    public AdminAnalyticsRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public AdminAnalyticsResponse fetchAnalytics() {
        UserStats userStats = jdbcTemplate.queryForObject("""
                SELECT
                    COUNT(*) AS total_users,
                    COALESCE(SUM(CASE WHEN active_yn = 1 THEN 1 ELSE 0 END), 0) AS active_users,
                    COALESCE(SUM(CASE WHEN role = 'PLAYER' THEN 1 ELSE 0 END), 0) AS players,
                    COALESCE(SUM(CASE WHEN role = 'OWNER' THEN 1 ELSE 0 END), 0) AS owners,
                    COALESCE(SUM(CASE WHEN role = 'ADMIN' THEN 1 ELSE 0 END), 0) AS admins
                FROM users
                """, (rs, rowNum) -> new UserStats(
                rs.getLong("total_users"),
                rs.getLong("active_users"),
                rs.getLong("players"),
                rs.getLong("owners"),
                rs.getLong("admins")
        ));

        FacilityStats facilityStats = jdbcTemplate.queryForObject("""
                SELECT
                    COUNT(*) AS total_facilities,
                    COALESCE(SUM(CASE WHEN approval_status = 'APPROVED' THEN 1 ELSE 0 END), 0) AS approved,
                    COALESCE(SUM(CASE WHEN approval_status = 'PENDING' THEN 1 ELSE 0 END), 0) AS pending,
                    COALESCE(SUM(CASE WHEN approval_status = 'REJECTED' THEN 1 ELSE 0 END), 0) AS rejected,
                    COALESCE(SUM(CASE WHEN approval_status = 'DRAFT' THEN 1 ELSE 0 END), 0) AS draft,
                    COALESCE(SUM(CASE WHEN approval_status = 'INACTIVE' THEN 1 ELSE 0 END), 0) AS inactive
                FROM facilities
                WHERE active_yn = 1
                """, (rs, rowNum) -> new FacilityStats(
                rs.getLong("total_facilities"),
                rs.getLong("approved"),
                rs.getLong("pending"),
                rs.getLong("rejected"),
                rs.getLong("draft"),
                rs.getLong("inactive")
        ));

        BookingStats bookingStats = jdbcTemplate.queryForObject("""
                SELECT
                    COUNT(*) AS total_bookings,
                    COALESCE(SUM(CASE WHEN booking_status = 'CONFIRMED' THEN 1 ELSE 0 END), 0) AS confirmed,
                    COALESCE(SUM(CASE WHEN booking_status = 'PENDING' THEN 1 ELSE 0 END), 0) AS pending,
                    COALESCE(SUM(CASE WHEN booking_status = 'COMPLETED' THEN 1 ELSE 0 END), 0) AS completed,
                    COALESCE(SUM(CASE WHEN booking_status = 'CANCELLED' THEN 1 ELSE 0 END), 0) AS cancelled,
                    COALESCE(SUM(CASE WHEN booking_status = 'EXPIRED' THEN 1 ELSE 0 END), 0) AS expired
                FROM bookings
                WHERE active_yn = 1
                """, (rs, rowNum) -> new BookingStats(
                rs.getLong("total_bookings"),
                rs.getLong("confirmed"),
                rs.getLong("pending"),
                rs.getLong("completed"),
                rs.getLong("cancelled"),
                rs.getLong("expired")
        ));

        RevenueStats revenueStats = jdbcTemplate.queryForObject("""
                SELECT
                    COALESCE(SUM(CASE WHEN payment_type = 'PAYMENT' AND payment_status = 'SUCCESS' THEN amount ELSE 0 END), 0) AS total_revenue,
                    COALESCE(SUM(CASE WHEN payment_type = 'REFUND' OR payment_status = 'REFUNDED' THEN amount ELSE 0 END), 0) AS total_refunded,
                    COALESCE(SUM(CASE WHEN payment_type = 'PAYMENT' AND payment_status = 'SUCCESS' THEN 1 ELSE 0 END), 0) AS successful_payments,
                    COALESCE(SUM(CASE WHEN payment_status = 'FAILED' THEN 1 ELSE 0 END), 0) AS failed_payments
                FROM payments
                WHERE active_yn = 1
                """, (rs, rowNum) -> {
            BigDecimal totalRevenue = rs.getBigDecimal("total_revenue");
            BigDecimal totalRefunded = rs.getBigDecimal("total_refunded");
            if (totalRevenue == null) totalRevenue = BigDecimal.ZERO;
            if (totalRefunded == null) totalRefunded = BigDecimal.ZERO;
            return new RevenueStats(
                    totalRevenue,
                    totalRefunded,
                    totalRevenue.subtract(totalRefunded),
                    rs.getLong("successful_payments"),
                    rs.getLong("failed_payments")
            );
        });

        List<MonthlyMetric> monthlySeries = jdbcTemplate.query("""
                SELECT
                    DATE_FORMAT(created_at, '%Y-%m') AS month_key,
                    COUNT(*) AS booking_count,
                    COALESCE(SUM(CASE WHEN booking_status IN ('CONFIRMED', 'COMPLETED') THEN final_amount ELSE 0 END), 0) AS revenue
                FROM bookings
                WHERE active_yn = 1
                  AND created_at >= DATE_SUB(DATE_FORMAT(NOW(), '%Y-%m-01'), INTERVAL 5 MONTH)
                GROUP BY DATE_FORMAT(created_at, '%Y-%m')
                ORDER BY month_key ASC
                """, (rs, rowNum) -> new MonthlyMetric(
                rs.getString("month_key"),
                rs.getLong("booking_count"),
                rs.getBigDecimal("revenue") != null ? rs.getBigDecimal("revenue") : BigDecimal.ZERO
        ));

        List<SportMetric> bookingsBySport = jdbcTemplate.query("""
                SELECT
                    s.sport_name,
                    COUNT(DISTINCT fs.facility_id) AS facility_count,
                    COUNT(DISTINCT b.booking_id) AS booking_count
                FROM sports s
                LEFT JOIN facility_sports fs ON fs.sport_id = s.sport_id AND fs.active_yn = 1
                LEFT JOIN facilities f ON f.facility_id = fs.facility_id AND f.active_yn = 1
                LEFT JOIN courts c ON c.facility_id = f.facility_id AND c.active_yn = 1
                LEFT JOIN bookings b ON b.court_id = c.court_id AND b.active_yn = 1
                WHERE s.active_yn = 1
                GROUP BY s.sport_id, s.sport_name
                ORDER BY booking_count DESC, facility_count DESC, s.sport_name ASC
                """, (rs, rowNum) -> new SportMetric(
                rs.getString("sport_name"),
                rs.getLong("booking_count"),
                rs.getLong("facility_count")
        ));

        List<TopFacilityMetric> topFacilities = jdbcTemplate.query("""
                SELECT
                    f.facility_id,
                    f.facility_name,
                    f.city,
                    COUNT(b.booking_id) AS booking_count,
                    COALESCE(SUM(CASE WHEN b.booking_status IN ('CONFIRMED', 'COMPLETED') THEN b.final_amount ELSE 0 END), 0) AS revenue
                FROM facilities f
                LEFT JOIN courts c ON c.facility_id = f.facility_id AND c.active_yn = 1
                LEFT JOIN bookings b ON b.court_id = c.court_id AND b.active_yn = 1
                WHERE f.active_yn = 1 AND f.approval_status = 'APPROVED'
                GROUP BY f.facility_id, f.facility_name, f.city
                ORDER BY booking_count DESC, revenue DESC, f.facility_name ASC
                LIMIT 5
                """, (rs, rowNum) -> new TopFacilityMetric(
                rs.getLong("facility_id"),
                rs.getString("facility_name"),
                rs.getString("city"),
                rs.getLong("booking_count"),
                rs.getBigDecimal("revenue") != null ? rs.getBigDecimal("revenue") : BigDecimal.ZERO
        ));

        return new AdminAnalyticsResponse(
                userStats,
                facilityStats,
                bookingStats,
                revenueStats,
                monthlySeries,
                bookingsBySport,
                topFacilities
        );
    }
}
