package com.quickcourt.repository;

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
}
