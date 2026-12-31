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
import com.quickcourt.repository.CourtBlockRepository;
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

    private static final int PAYMENT_HOLD_MINUTES = 5;
    private static final DateTimeFormatter REF_DATE = DateTimeFormatter.ofPattern("yyyyMMdd");

    private final PaymentRepository paymentRepository;
    private final BookingRepository bookingRepository;
    private final CourtBlockRepository courtBlockRepository;
    private final NotificationService notificationService;
    private final TwilioWhatsAppService twilioWhatsAppService;

    public PaymentService(
            PaymentRepository paymentRepository,
            BookingRepository bookingRepository,
            CourtBlockRepository courtBlockRepository,
            NotificationService notificationService,
            TwilioWhatsAppService twilioWhatsAppService
    ) {
        this.paymentRepository = paymentRepository;
        this.bookingRepository = bookingRepository;
        this.courtBlockRepository = courtBlockRepository;
        this.notificationService = notificationService;
        this.twilioWhatsAppService = twilioWhatsAppService;
    }

    @Transactional
    public PaymentResponse processPayment(
            Long bookingId,
            CreatePaymentRequest request,
            CustomUserDetails user
    ) {
        // First lock the booking row, then the court row (consistent lock order prevents deadlocks)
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

        // Enforce 5-minute payment window
        if (booking.getCreatedAt() != null
                && booking.getCreatedAt().plusMinutes(PAYMENT_HOLD_MINUTES).isBefore(LocalDateTime.now())) {
            bookingRepository.updateStatuses(bookingId, BookingStatus.EXPIRED, booking.getPaymentStatus());
            throw new ConflictException("Payment window (5 minutes) has expired. Please select the slot again.");
        }

        // Lock the court row for milliseconds to guarantee first successful payer wins the slot
        bookingRepository.lockCourtForBooking(booking.getCourtId())
                .orElseThrow(() -> new ResourceNotFoundException("Court not found"));

        if (courtBlockRepository.existsOverlap(booking.getCourtId(), booking.getStartTime(), booking.getEndTime())) {
            bookingRepository.updateStatuses(bookingId, BookingStatus.EXPIRED, booking.getPaymentStatus());
            throw new ConflictException("This slot was blocked for maintenance before payment completed");
        }
        if (bookingRepository.hasOverlappingConfirmedBooking(
                booking.getCourtId(), booking.getStartTime(), booking.getEndTime(), bookingId)) {
            bookingRepository.updateStatuses(bookingId, BookingStatus.EXPIRED, booking.getPaymentStatus());
            throw new ConflictException("Another player completed payment for this slot first. You were not charged.");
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
            // Expire any competing unpaid PENDING attempts for the exact same overlapping slot
            bookingRepository.expireOtherPendingOverlaps(
                    booking.getCourtId(), booking.getStartTime(), booking.getEndTime(), bookingId
            );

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
            // Send automated WhatsApp confirmation if TWILIO_* env vars are configured
            twilioWhatsAppService.sendBookingConfirmation(
                    user.getPhone(),
                    booking.getBookingReference(),
                    booking.getFacilityName(),
                    booking.getCourtName(),
                    booking.getStartTime(),
                    booking.getEndTime()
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

    @Transactional
    public PaymentResponse completeRefund(Long paymentId) {
        Payment refund = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment record not found with ID: " + paymentId));

        if (refund.getPaymentType() != PaymentType.REFUND) {
            throw new IllegalArgumentException("Payment record is not a refund");
        }
        if (refund.getPaymentStatus() == PaymentRecordStatus.REFUNDED) {
            throw new ConflictException("Refund is already completed");
        }

        int updated = paymentRepository.markRefundCompleted(paymentId);
        if (updated == 0) {
            throw new ConflictException("Refund is not in INITIATED status");
        }

        Booking booking = bookingRepository.findByIdForUpdate(refund.getBookingId())
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found"));

        boolean isFullRefund = refund.getAmount().compareTo(booking.getFinalAmount()) >= 0;
        PaymentStatus finalPaymentStatus = isFullRefund ? PaymentStatus.REFUNDED : PaymentStatus.PARTIALLY_REFUNDED;
        bookingRepository.updateStatuses(booking.getBookingId(), booking.getBookingStatus(), finalPaymentStatus);

        notificationService.notify(
                booking.getUserId(),
                "Refund Credited",
                "Your refund of INR " + refund.getAmount() + " for booking "
                        + booking.getBookingReference() + " has been completed.",
                "PAYMENT",
                paymentId
        );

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
