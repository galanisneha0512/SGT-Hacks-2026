package com.quickcourt.dto;

import java.math.BigDecimal;
import java.util.List;

public record AdminAnalyticsResponse(
        UserStats users,
        FacilityStats facilities,
        BookingStats bookings,
        RevenueStats revenue,
        List<MonthlyMetric> monthlySeries,
        List<SportMetric> bookingsBySport,
        List<TopFacilityMetric> topFacilities,
        List<PeakHourMetric> peakHours
) {
    public record UserStats(
            long totalUsers,
            long activeUsers,
            long players,
            long owners,
            long admins
    ) {}

    public record FacilityStats(
            long totalFacilities,
            long approved,
            long pending,
            long rejected,
            long draft,
            long inactive
    ) {}

    public record BookingStats(
            long totalBookings,
            long confirmed,
            long pending,
            long completed,
            long cancelled,
            long expired
    ) {}

    public record RevenueStats(
            BigDecimal totalRevenue,
            BigDecimal totalRefunded,
            BigDecimal pendingRefunds,
            BigDecimal netRevenue,
            long successfulPayments,
            long failedPayments
    ) {}

    public record MonthlyMetric(
            String month,
            long bookings,
            BigDecimal revenue
    ) {}

    public record SportMetric(
            String sportName,
            long bookings,
            long facilities
    ) {}

    public record TopFacilityMetric(
            Long facilityId,
            String facilityName,
            String city,
            long bookings,
            BigDecimal revenue
    ) {}

    public record PeakHourMetric(
            int hour,
            long bookings
    ) {}

    public record OwnerAnalyticsResponse(
            FacilityStats facilities,
            BookingStats bookings,
            RevenueStats revenue,
            List<MonthlyMetric> monthlySeries,
            List<PeakHourMetric> peakHours,
            List<TopFacilityMetric> topFacilities
    ) {}
}
