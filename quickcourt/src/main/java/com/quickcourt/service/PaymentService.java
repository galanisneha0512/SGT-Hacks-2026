package com.quickcourt.service;

import com.quickcourt.dto.CreatePaymentRequest;
import com.quickcourt.dto.PaymentResponse;
import com.quickcourt.exception.ConflictException;
import com.quickcourt.exception.ForbiddenOperationException;
import com.quickcourt.exception.ResourceNotFoundException;
import com.quickcourt.model.Booking;
import com.quickcourt.model.BookingStatus;
import com.quickcourt.model.Payment;
import com.quickcourt.model.PaymentMethod;
import com.quickcourt.model.PaymentRecordStatus;
import com.quickcourt.model.PaymentStatus;
import com.quickcourt.model.PaymentType;
import com.quickcourt.repository.BookingRepository;
import com.quickcourt.repository.PaymentRepository;
import com.quickcourt.security.CustomUserDetails;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;

@Service
public class PaymentService {

    private static final DateTimeFormatter REF_DATE = DateTimeFormatter.ofPattern("yyyyMMdd");

    private final PaymentRepository paymentRepository;
    private final BookingRepository bookingRepository;
    private final NotificationService notificationService;

    public PaymentService(
            PaymentRepository paymentRepository,
            BookingRepository bookingRepository,
            NotificationService notificationService
    ) {
        this.paymentRepository = paymentRepository;
        this.bookingRepository = bookingRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public PaymentResponse processPayment(
            Long bookingId,
            CreatePaymentRequest request,
            CustomUserDetails user
    ) {
        Booking booking = bookingRepository.findByIdForUpdate(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found with ID: " + bookingId));

        boolean isAdmin = "ADMIN".equalsIgnoreCase(user.getRole());
        if (!isAdmin && !booking.getUserId().equals(user.getUserId())) {
            throw new ForbiddenOperationException("You can only pay for your own bookings");
        }

        if (booking.getBookingStatus() == BookingStatus.CANCELLED
                || booking.getBookingStatus() == BookingStatus.EXPIRED
                || booking.getBookingStatus() == BookingStatus.COMPLETED) {
            throw new ConflictException("Cannot pay for a " + booking.getBookingStatus() + " booking");
        }
        if (booking.getPaymentStatus() == PaymentStatus.PAID) {
            throw new ConflictException("This booking is already paid");
        }

        String provider = (request.getPaymentProvider() != null && !request.getPaymentProvider().isBlank())
                ? request.getPaymentProvider().trim()
                : (request.getPaymentMethod() == PaymentMethod.CASH ? "Venue Desk" : "QuickCourt Simulated");

        Payment payment = new Payment();
        payment.setBookingId(bookingId);
        payment.setTransactionReference(generateTxnRef());
        payment.setPaymentType(PaymentType.PAYMENT);
        payment.setPaymentMethod(request.getPaymentMethod());
        payment.setAmount(booking.getFinalAmount());
        payment.setPaymentProvider(provider);

        BookingStatus newBookingStatus;
        PaymentStatus newPaymentStatus;

        if (request.isSimulateFailure()) {
            payment.setPaymentStatus(PaymentRecordStatus.FAILED);
            payment.setPaidAt(null);
            newBookingStatus = BookingStatus.PENDING;
            newPaymentStatus = PaymentStatus.FAILED;
        } else if (request.getPaymentMethod() == PaymentMethod.CASH) {
            payment.setPaymentStatus(PaymentRecordStatus.INITIATED);
            payment.setPaidAt(null);
            newBookingStatus = BookingStatus.CONFIRMED;
            newPaymentStatus = PaymentStatus.PENDING;
        } else {
            payment.setPaymentStatus(PaymentRecordStatus.SUCCESS);
            payment.setPaidAt(LocalDateTime.now());
            newBookingStatus = BookingStatus.CONFIRMED;
            newPaymentStatus = PaymentStatus.PAID;
        }

        Long paymentId = paymentRepository.save(payment);
        bookingRepository.updateStatuses(bookingId, newBookingStatus, newPaymentStatus);

        if (newBookingStatus == BookingStatus.CONFIRMED) {
            notificationService.notify(
                    booking.getUserId(),
                    "Booking Confirmed",
                    "Your booking " + booking.getBookingReference() + " for "
                            + booking.getCourtName() + " at " + booking.getFacilityName() + " is confirmed.",
                    "PAYMENT",
                    paymentId
            );
            notificationService.notify(
                    booking.getFacilityOwnerId(),
                    "New Confirmed Booking",
                    booking.getUserName() + " booked " + booking.getCourtName()
                            + " (" + booking.getBookingReference() + ").",
                    "BOOKING",
                    bookingId
            );
        } else {
            notificationService.notify(
                    booking.getUserId(),
                    "Payment Failed",
                    "Payment failed for booking " + booking.getBookingReference() + ". Please retry.",
                    "PAYMENT",
                    paymentId
            );
        }

        return PaymentResponse.from(
                paymentRepository.findById(paymentId)
                        .orElseThrow(() -> new ResourceNotFoundException("Payment not found"))
        );
    }

    @Transactional(readOnly = true)
    public List<PaymentResponse> getBookingPayments(Long bookingId, CustomUserDetails user) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found with ID: " + bookingId));

        boolean isAdmin = "ADMIN".equalsIgnoreCase(user.getRole());
        boolean isOwner = booking.getFacilityOwnerId().equals(user.getUserId());
        boolean isBooker = booking.getUserId().equals(user.getUserId());
        if (!isAdmin && !isOwner && !isBooker) {
            throw new ForbiddenOperationException("You do not have access to this booking's payments");
        }

        return paymentRepository.findByBookingId(bookingId)
                .stream()
                .map(PaymentResponse::from)
                .toList();
    }

    private String generateTxnRef() {
        String date = LocalDate.now().format(REF_DATE);
        String suffix = UUID.randomUUID().toString().replace("-", "").substring(0, 8).toUpperCase();
        return "TXN-QC-" + date + "-" + suffix;
    }
}
