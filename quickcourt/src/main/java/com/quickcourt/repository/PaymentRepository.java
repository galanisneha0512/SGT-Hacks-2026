package com.quickcourt.repository;

import com.quickcourt.dto.AdminPaymentResponse;
import com.quickcourt.model.Payment;
import com.quickcourt.model.PaymentMethod;
import com.quickcourt.model.PaymentRecordStatus;
import com.quickcourt.model.PaymentType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.sql.Timestamp;
import java.sql.Types;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Repository
public class PaymentRepository {

    private static final RowMapper<Payment> PAYMENT_ROW_MAPPER = (rs, rowNum) -> {
        Payment p = new Payment();
        p.setPaymentId(rs.getLong("payment_id"));
        p.setBookingId(rs.getLong("booking_id"));
        p.setTransactionReference(rs.getString("transaction_reference"));
        p.setPaymentType(PaymentType.valueOf(rs.getString("payment_type")));
        p.setPaymentMethod(PaymentMethod.valueOf(rs.getString("payment_method")));
        p.setAmount(rs.getBigDecimal("amount"));
        p.setPaymentStatus(PaymentRecordStatus.valueOf(rs.getString("payment_status")));
        p.setPaymentProvider(rs.getString("payment_provider"));
        Timestamp paidAt = rs.getTimestamp("paid_at");
        p.setPaidAt(paidAt != null ? paidAt.toLocalDateTime() : null);
        Timestamp createdAt = rs.getTimestamp("created_at");
        p.setCreatedAt(createdAt != null ? createdAt.toLocalDateTime() : null);
        return p;
    };

    private final JdbcTemplate jdbcTemplate;

    public PaymentRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public Long save(Payment payment) {
        String sql = """
            INSERT INTO payments (
                booking_id, transaction_reference, payment_type, payment_method,
                amount, payment_status, payment_provider, paid_at, active_yn
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
            """;

        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(connection -> {
            PreparedStatement ps = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            ps.setLong(1, payment.getBookingId());
            ps.setString(2, payment.getTransactionReference());
            ps.setString(3, payment.getPaymentType().name());
            ps.setString(4, payment.getPaymentMethod().name());
            ps.setBigDecimal(5, payment.getAmount());
            ps.setString(6, payment.getPaymentStatus().name());
            ps.setString(7, payment.getPaymentProvider());
            if (payment.getPaidAt() != null) {
                ps.setTimestamp(8, Timestamp.valueOf(payment.getPaidAt()));
            } else {
                ps.setNull(8, Types.TIMESTAMP);
            }
            return ps;
        }, keyHolder);

        Number key = keyHolder.getKey();
        if (key == null) {
            throw new IllegalStateException("Could not retrieve generated payment ID");
        }
        return key.longValue();
    }

    public Optional<Payment> findById(Long paymentId) {
        String sql = "SELECT * FROM payments WHERE payment_id = ? AND active_yn = 1";
        return jdbcTemplate.query(sql, ps -> ps.setLong(1, paymentId), PAYMENT_ROW_MAPPER)
                .stream()
                .findFirst();
    }

    public List<Payment> findByBookingId(Long bookingId) {
        String sql = """
            SELECT *
            FROM payments
            WHERE booking_id = ? AND active_yn = 1
            ORDER BY created_at DESC, payment_id DESC
            """;
        return jdbcTemplate.query(sql, ps -> ps.setLong(1, bookingId), PAYMENT_ROW_MAPPER);
    }

    public Optional<Payment> findLatestSuccessfulPayment(Long bookingId) {
        String sql = """
            SELECT *
            FROM payments
            WHERE booking_id = ?
              AND active_yn = 1
              AND payment_type = 'PAYMENT'
              AND payment_status = 'SUCCESS'
            ORDER BY paid_at DESC, payment_id DESC
            LIMIT 1
            """;
        return jdbcTemplate.query(sql, ps -> ps.setLong(1, bookingId), PAYMENT_ROW_MAPPER)
                .stream()
                .findFirst();
    }

    public int markRefundCompleted(Long paymentId) {
        String sql = """
            UPDATE payments
            SET payment_status = 'REFUNDED',
                paid_at = NOW()
            WHERE payment_id = ?
              AND active_yn = 1
              AND payment_type = 'REFUND'
              AND payment_status = 'INITIATED'
            """;
        return jdbcTemplate.update(sql, paymentId);
    }

    public List<AdminPaymentResponse> findForAdmin(
            PaymentRecordStatus status,
            PaymentMethod method,
            int page,
            int size
    ) {
        StringBuilder sql = new StringBuilder("""
            SELECT
                p.payment_id,
                p.booking_id,
                b.booking_reference,
                u.full_name AS user_name,
                u.email AS user_email,
                f.facility_name,
                c.court_name,
                p.transaction_reference,
                p.payment_type,
                p.payment_method,
                p.amount,
                p.payment_status,
                p.payment_provider,
                p.paid_at,
                p.created_at
            FROM payments p
            INNER JOIN bookings b ON b.booking_id = p.booking_id
            INNER JOIN users u ON u.user_id = b.user_id
            INNER JOIN courts c ON c.court_id = b.court_id
            INNER JOIN facilities f ON f.facility_id = c.facility_id
            WHERE p.active_yn = 1
            """);
        List<Object> params = new ArrayList<>();
        appendAdminPaymentFilters(sql, params, status, method);
        sql.append(" ORDER BY p.created_at DESC, p.payment_id DESC LIMIT ? OFFSET ?");
        params.add(size);
        params.add(page * size);

        return jdbcTemplate.query(sql.toString(), (rs, rowNum) -> {
            Timestamp paidAt = rs.getTimestamp("paid_at");
            Timestamp createdAt = rs.getTimestamp("created_at");
            return new AdminPaymentResponse(
                    rs.getLong("payment_id"),
                    rs.getLong("booking_id"),
                    rs.getString("booking_reference"),
                    rs.getString("user_name"),
                    rs.getString("user_email"),
                    rs.getString("facility_name"),
                    rs.getString("court_name"),
                    rs.getString("transaction_reference"),
                    PaymentType.valueOf(rs.getString("payment_type")),
                    PaymentMethod.valueOf(rs.getString("payment_method")),
                    rs.getBigDecimal("amount"),
                    PaymentRecordStatus.valueOf(rs.getString("payment_status")),
                    rs.getString("payment_provider"),
                    paidAt != null ? paidAt.toLocalDateTime() : null,
                    createdAt != null ? createdAt.toLocalDateTime() : null
            );
        }, params.toArray());
    }

    public long countForAdmin(PaymentRecordStatus status, PaymentMethod method) {
        StringBuilder sql = new StringBuilder("SELECT COUNT(*) FROM payments p WHERE p.active_yn = 1");
        List<Object> params = new ArrayList<>();
        appendAdminPaymentFilters(sql, params, status, method);
        Long count = jdbcTemplate.queryForObject(sql.toString(), Long.class, params.toArray());
        return count != null ? count : 0L;
    }

    private void appendAdminPaymentFilters(
            StringBuilder sql,
            List<Object> params,
            PaymentRecordStatus status,
            PaymentMethod method
    ) {
        if (status != null) {
            sql.append(" AND p.payment_status = ?");
            params.add(status.name());
        }
        if (method != null) {
            sql.append(" AND p.payment_method = ?");
            params.add(method.name());
        }
    }
}
