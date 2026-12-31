package com.quickcourt.service;

import com.quickcourt.dto.BookingResponse;
import com.quickcourt.dto.CancelBookingRequest;
import com.quickcourt.dto.CreateBookingRequest;
import com.quickcourt.dto.PagedResponse;
import com.quickcourt.exception.ConflictException;
import com.quickcourt.exception.ForbiddenOperationException;
import com.quickcourt.exception.ResourceNotFoundException;
import com.quickcourt.model.Booking;
import com.quickcourt.model.BookingStatus;
import com.quickcourt.model.CourtHour;
import com.quickcourt.model.FacilityStatus;
import com.quickcourt.model.Payment;
import com.quickcourt.model.PaymentMethod;
import com.quickcourt.model.PaymentRecordStatus;
import com.quickcourt.model.PaymentStatus;
import com.quickcourt.model.PaymentType;
import com.quickcourt.repository.BookingRepository;
import com.quickcourt.repository.BookingRepository.LockedCourtInfo;
import com.quickcourt.repository.CourtBlockRepository;
import com.quickcourt.repository.CourtHourRepository;
import com.quickcourt.repository.PaymentRepository;
import com.quickcourt.security.CustomUserDetails;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class BookingService {

    public record CancelBookingResult(
            BookingResponse booking,
            int refundPercentage,
            BigDecimal refundAmount,
            String refundStatus,
            String estimatedRefundWindow,
            String message
    ) {}

    private static final Logger log = LoggerFactory.getLogger(BookingService.class);
    private static final int MAX_PAGE_SIZE = 50;
    private static final int PAYMENT_HOLD_MINUTES = 5;
    private static final DateTimeFormatter REF_DATE = DateTimeFormatter.ofPattern("yyyyMMdd");

    private final BookingRepository bookingRepository;
    private final CourtHourRepository courtHourRepository;
    private final CourtBlockRepository courtBlockRepository;
    private final PaymentRepository paymentRepository;
    private final NotificationService notificationService;

    public BookingService(
            BookingRepository bookingRepository,
            CourtHourRepository courtHourRepository,
            CourtBlockRepository courtBlockRepository,
            PaymentRepository paymentRepository,
            NotificationService notificationService
    ) {
        this.bookingRepository = bookingRepository;
        this.courtHourRepository = courtHourRepository;
        this.courtBlockRepository = courtBlockRepository;
        this.paymentRepository = paymentRepository;
        this.notificationService = notificationService;
    }

    /**
     * Releases unpaid PENDING bookings older than 5 minutes (no sleeping threads)
     * and marks finished CONFIRMED bookings as COMPLETED so reviews can be submitted.
     */
    @Scheduled(fixedRate = 60_000)
    @Transactional
    public void runBookingHousekeeping() {
        int expired = bookingRepository.expireStalePendingBookings(PAYMENT_HOLD_MINUTES);
        int completed = bookingRepository.completePastConfirmedBookings();
        if (expired > 0 || completed > 0) {
            log.debug("Booking housekeeping: expired={}, completed={}", expired, completed);
        }
    }

    @Transactional
    public BookingResponse createBooking(CreateBookingRequest request, CustomUserDetails user) {
        LocalDateTime startTime = request.getStartTime();
        LocalDateTime endTime = request.getEndTime();

        if (!endTime.isAfter(startTime)) {
            throw new IllegalArgumentException("End time must be after start time");
        }
        if (!startTime.isAfter(LocalDateTime.now())) {
            throw new IllegalArgumentException("Cannot book a slot in the past");
        }
        if (!startTime.toLocalDate().equals(endTime.toLocalDate())) {
            throw new IllegalArgumentException("Booking must start and end on the same date");
        }

        // Short-lived InnoDB row lock (milliseconds) serializes concurrent booking checks
        LockedCourtInfo court = bookingRepository.lockCourtForBooking(request.getCourtId())
                .orElseThrow(() -> new ResourceNotFoundException("Court not found with ID: " + request.getCourtId()));

        if (!FacilityStatus.APPROVED.name().equals(court.approvalStatus())) {
            throw new IllegalArgumentException("Cannot book a court in an unapproved facility");
        }

        LocalDate bookingDate = startTime.toLocalDate();
        int dayOfWeek = bookingDate.getDayOfWeek().getValue();
        Optional<CourtHour> daySchedule = courtHourRepository.findByCourtIdAndDay(court.courtId(), dayOfWeek);

        if (daySchedule.isPresent() && daySchedule.get().isClosed()) {
            throw new IllegalArgumentException("This court is closed on " + bookingDate.getDayOfWeek());
        }

        LocalTime opensAt = daySchedule.map(CourtHour::getOpensAt).orElse(court.opensAt());
        LocalTime closesAt = daySchedule.map(CourtHour::getClosesAt).orElse(court.closesAt());
        LocalDateTime dayStart = bookingDate.atTime(opensAt);
        LocalDateTime dayEnd = bookingDate.atTime(closesAt);

        if (startTime.isBefore(dayStart) || endTime.isAfter(dayEnd)) {
            throw new IllegalArgumentException(
                    "Requested time must be within court operating hours (" + opensAt + " - " + closesAt + ")"
            );
        }

        long totalMinutes = Duration.between(startTime, endTime).toMinutes();
        int slotDuration = court.slotDurationMinutes();
        BigDecimal baseAmount;

        if (request.isFlexible()) {
            // Flexible mid-slot booking: 15-min increments, minimum 30 min, pro-rated pricing
            if (totalMinutes < 30 || totalMinutes % 15 != 0) {
                throw new IllegalArgumentException(
                        "Flexible booking duration must be at least 30 minutes and in 15-minute steps"
                );
            }
            if (startTime.getMinute() % 15 != 0 || startTime.getSecond() != 0) {
                throw new IllegalArgumentException(
                        "Flexible start time must align to a 15-minute boundary (e.g. :00, :15, :30, :45)"
                );
            }
            baseAmount = court.pricePerSlot()
                    .multiply(BigDecimal.valueOf(totalMinutes))
                    .divide(BigDecimal.valueOf(slotDuration), 2, RoundingMode.HALF_UP);
        } else {
            if (totalMinutes <= 0 || totalMinutes % slotDuration != 0) {
                throw new IllegalArgumentException(
                        "Booking duration must be a multiple of " + slotDuration + " minutes"
                );
            }
            long offsetMinutes = Duration.between(dayStart, startTime).toMinutes();
            if (offsetMinutes % slotDuration != 0) {
                throw new IllegalArgumentException(
                        "Start time must align with " + slotDuration + "-minute slots starting at " + opensAt
                );
            }
            long slotCount = totalMinutes / slotDuration;
            baseAmount = court.pricePerSlot().multiply(BigDecimal.valueOf(slotCount));
        }

        if (courtBlockRepository.existsOverlap(court.courtId(), startTime, endTime)) {
            throw new ConflictException("Selected slot overlaps with a maintenance block");
        }
        // Only CONFIRMED/COMPLETED bookings block others; unpaid PENDING stays visible until paid.
        // PaymentService re-checks under the court row lock so the first payer always wins.
        if (bookingRepository.hasOverlappingConfirmedBooking(court.courtId(), startTime, endTime, null)) {
            throw new ConflictException("Selected slot is already booked");
        }

        // Prevent duplicate PENDING rows if the same user double-clicks or re-opens checkout
        Optional<Booking> existingPending = bookingRepository.findActivePendingForUserSlot(
                user.getUserId(), court.courtId(), startTime, endTime, PAYMENT_HOLD_MINUTES
        );
        if (existingPending.isPresent()) {
            return BookingResponse.from(existingPending.get());
        }

        BigDecimal discountAmount = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        BigDecimal finalAmount = baseAmount.subtract(discountAmount);

        Booking booking = new Booking();
        booking.setBookingReference(generateReference("QC"));
        booking.setUserId(user.getUserId());
        booking.setCourtId(court.courtId());
        booking.setStartTime(startTime);
        booking.setEndTime(endTime);
        booking.setSlotDurationMinutes((int) totalMinutes);
        booking.setBaseAmount(baseAmount);
        booking.setDiscountAmount(discountAmount);
        booking.setFinalAmount(finalAmount);
        booking.setBookingStatus(BookingStatus.PENDING);
        booking.setPaymentStatus(PaymentStatus.UNPAID);

        Long bookingId = bookingRepository.save(booking);

        // Notifications are only sent once payment completes (or fails) in PaymentService.
        return BookingResponse.from(requireBooking(bookingId));
    }

    @Transactional(readOnly = true)
    public BookingResponse getBookingById(Long bookingId, CustomUserDetails user) {
        Booking booking = requireBooking(bookingId);
        verifyCanView(booking, user);
        return BookingResponse.from(booking);
    }

    @Transactional(readOnly = true)
    public PagedResponse<BookingResponse> getMyBookings(
            Long userId,
            BookingStatus status,
            int page,
            int size
    ) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), MAX_PAGE_SIZE);

        List<BookingResponse> items = bookingRepository
                .findByUserId(userId, status, safePage, safeSize)
                .stream()
                .map(BookingResponse::from)
                .toList();

        long totalItems = bookingRepository.countByUserId(userId, status);
        return PagedResponse.of(items, safePage, safeSize, totalItems);
    }

    @Transactional(readOnly = true)
    public PagedResponse<BookingResponse> getOwnerBookings(
            Long ownerId,
            Long facilityId,
            BookingStatus status,
            int page,
            int size
    ) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), MAX_PAGE_SIZE);

        List<BookingResponse> items = bookingRepository
                .findByOwnerId(ownerId, facilityId, status, safePage, safeSize)
                .stream()
                .map(BookingResponse::from)
                .toList();

        long totalItems = bookingRepository.countByOwnerId(ownerId, facilityId, status);
        return PagedResponse.of(items, safePage, safeSize, totalItems);
    }

    @Transactional(readOnly = true)
    public PagedResponse<BookingResponse> getAllBookingsForAdmin(
            BookingStatus status,
            int page,
            int size
    ) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), MAX_PAGE_SIZE);

        List<BookingResponse> items = bookingRepository
                .findAll(status, safePage, safeSize)
                .stream()
                .map(BookingResponse::from)
                .toList();

        long totalItems = bookingRepository.countAll(status);
        return PagedResponse.of(items, safePage, safeSize, totalItems);
    }

    /**
     * Realistic tiered cancellation & asynchronous refund policy:
     * - Cancelled by Owner/Admin -> 100% refund initiated (24-48 hours)
     * - Player cancels >= 24h before slot -> 100% refund initiated (24-48 hours)
     * - Player cancels 6-24h before slot  -> 70% refund initiated (24-48 hours)
     * - Player cancels < 6h before slot   -> 0% refund (slot released)
     */
    @Transactional
    public CancelBookingResult cancelBooking(
            Long bookingId,
            CancelBookingRequest request,
            CustomUserDetails user
    ) {
        Booking booking = bookingRepository.findByIdForUpdate(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found with ID: " + bookingId));

        verifyCanView(booking, user);

        if (booking.getBookingStatus() == BookingStatus.CANCELLED) {
            throw new ConflictException("Booking is already cancelled");
        }
        if (booking.getBookingStatus() == BookingStatus.COMPLETED
                || booking.getBookingStatus() == BookingStatus.EXPIRED) {
            throw new ConflictException("Cannot cancel a " + booking.getBookingStatus() + " booking");
        }
        LocalDateTime now = LocalDateTime.now();
        if (!booking.getStartTime().isAfter(now)) {
            throw new IllegalArgumentException("Cannot cancel a booking that has already started or passed");
        }

        boolean cancelledByStaff = "ADMIN".equalsIgnoreCase(user.getRole())
                || booking.getFacilityOwnerId().equals(user.getUserId());

        long hoursBefore = Duration.between(now, booking.getStartTime()).toHours();
        int refundPercent = resolveRefundPercentage(cancelledByStaff, hoursBefore);

        PaymentStatus updatedPaymentStatus = booking.getPaymentStatus();
        BigDecimal refundAmount = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        String refundStatus = "NOT_APPLICABLE";
        String estimatedWindow = null;

        if (booking.getPaymentStatus() == PaymentStatus.PAID && refundPercent > 0) {
            refundAmount = booking.getFinalAmount()
                    .multiply(BigDecimal.valueOf(refundPercent))
                    .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);

            Optional<Payment> paid = paymentRepository.findLatestSuccessfulPayment(bookingId);
            Payment refund = new Payment();
            refund.setBookingId(bookingId);
            refund.setTransactionReference(generateReference("REF"));
            refund.setPaymentType(PaymentType.REFUND);
            refund.setPaymentMethod(paid.map(Payment::getPaymentMethod).orElse(PaymentMethod.OTHER));
            refund.setAmount(refundAmount);
            // Asynchronous refund: remains INITIATED until settled in 24-48 hours
            refund.setPaymentStatus(PaymentRecordStatus.INITIATED);
            refund.setPaymentProvider(paid.map(Payment::getPaymentProvider).orElse("QuickCourt Simulated"));
            refund.setPaidAt(null);
            paymentRepository.save(refund);

            updatedPaymentStatus = PaymentStatus.PENDING;
            refundStatus = "INITIATED";
            estimatedWindow = "24-48 hours";
        } else if (booking.getPaymentStatus() == PaymentStatus.PAID) {
            refundStatus = "NO_REFUND";
        }

        String reason = (request != null && request.getReason() != null && !request.getReason().isBlank())
                ? request.getReason().trim()
                : (cancelledByStaff ? "Cancelled by facility/admin" : "Cancelled by user");

        bookingRepository.cancelBooking(bookingId, updatedPaymentStatus, reason);

        String message;
        if ("INITIATED".equals(refundStatus)) {
            message = "Booking cancelled. " + refundPercent + "% refund (INR " + refundAmount
                    + ") has been initiated and will be processed within 24-48 hours.";
        } else if ("NO_REFUND".equals(refundStatus)) {
            message = "Booking cancelled. As it is less than 6 hours before the slot, no refund applies.";
        } else {
            message = "Booking cancelled successfully.";
        }

        notificationService.notify(
                booking.getUserId(),
                "Booking Cancelled",
                message,
                "BOOKING",
                bookingId
        );

        if (!booking.getFacilityOwnerId().equals(booking.getUserId())) {
            notificationService.notify(
                    booking.getFacilityOwnerId(),
                    "Booking Cancelled",
                    "Booking " + booking.getBookingReference() + " at " + booking.getCourtName() + " was cancelled.",
                    "BOOKING",
                    bookingId
            );
        }

        return new CancelBookingResult(
                BookingResponse.from(requireBooking(bookingId)),
                booking.getPaymentStatus() == PaymentStatus.PAID ? refundPercent : 0,
                refundAmount,
                refundStatus,
                estimatedWindow,
                message
        );
    }

    private int resolveRefundPercentage(boolean cancelledByStaff, long hoursBefore) {
        if (cancelledByStaff || hoursBefore >= 24) {
            return 100;
        }
        if (hoursBefore >= 6) {
            return 70;
        }
        return 0;
    }

    private Booking requireBooking(Long bookingId) {
        return bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found with ID: " + bookingId));
    }

    private void verifyCanView(Booking booking, CustomUserDetails user) {
        boolean isAdmin = "ADMIN".equalsIgnoreCase(user.getRole());
        boolean isBooker = booking.getUserId().equals(user.getUserId());
        boolean isFacilityOwner = booking.getFacilityOwnerId().equals(user.getUserId());
        if (!isAdmin && !isBooker && !isFacilityOwner) {
            throw new ForbiddenOperationException("You do not have access to this booking");
        }
    }

    private String generateReference(String prefix) {
        String date = LocalDate.now().format(REF_DATE);
        String suffix = UUID.randomUUID().toString().replace("-", "").substring(0, 6).toUpperCase();
        return prefix + "-" + date + "-" + suffix;
    }
}
