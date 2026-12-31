package com.quickcourt.service;

import com.quickcourt.dto.CourtBlockResponse;
import com.quickcourt.dto.CourtHourRequest;
import com.quickcourt.dto.CourtHourResponse;
import com.quickcourt.dto.CourtHoursBulkRequest;
import com.quickcourt.dto.CourtResponse;
import com.quickcourt.dto.CreateCourtBlockRequest;
import com.quickcourt.dto.CreateCourtRequest;
import com.quickcourt.dto.SlotAvailabilityResponse;
import com.quickcourt.dto.SlotAvailabilityResponse.TimeSlot;
import com.quickcourt.dto.UpdateCourtRequest;
import com.quickcourt.exception.ForbiddenOperationException;
import com.quickcourt.exception.ResourceNotFoundException;
import com.quickcourt.model.Court;
import com.quickcourt.model.CourtBlock;
import com.quickcourt.model.CourtHour;
import com.quickcourt.model.Facility;
import com.quickcourt.model.SlotStatus;
import com.quickcourt.repository.CourtBlockRepository;
import com.quickcourt.repository.CourtHourRepository;
import com.quickcourt.repository.CourtRepository;
import com.quickcourt.repository.CourtRepository.TimeRange;
import com.quickcourt.repository.FacilityRepository;
import com.quickcourt.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

@Service
public class CourtService {

    private final CourtRepository courtRepository;
    private final CourtHourRepository courtHourRepository;
    private final CourtBlockRepository courtBlockRepository;
    private final FacilityRepository facilityRepository;
    private final UserRepository userRepository;

    public CourtService(
            CourtRepository courtRepository,
            CourtHourRepository courtHourRepository,
            CourtBlockRepository courtBlockRepository,
            FacilityRepository facilityRepository,
            UserRepository userRepository
    ) {
        this.courtRepository = courtRepository;
        this.courtHourRepository = courtHourRepository;
        this.courtBlockRepository = courtBlockRepository;
        this.facilityRepository = facilityRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public CourtResponse createCourt(Long facilityId, CreateCourtRequest request) {
        Facility facility = requireFacility(facilityId);
        verifyFacilityOwnershipOrAdmin(facility, request.getOwnerId());
        validateHours(request.getOpensAt(), request.getClosesAt());

        Court court = new Court();
        court.setFacilityId(facilityId);
        court.setCourtName(request.getCourtName().trim());
        court.setPricePerSlot(request.getPricePerSlot());
        court.setSlotDurationMinutes(request.getSlotDurationMinutes());
        court.setOpensAt(request.getOpensAt());
        court.setClosesAt(request.getClosesAt());

        Long courtId = courtRepository.save(court);
        return CourtResponse.from(requireCourt(courtId));
    }

    @Transactional(readOnly = true)
    public List<CourtResponse> getCourtsByFacility(Long facilityId) {
        requireFacility(facilityId);
        return courtRepository.findByFacilityId(facilityId)
                .stream()
                .map(CourtResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public CourtResponse getCourtById(Long courtId) {
        return CourtResponse.from(requireCourt(courtId));
    }

    @Transactional
    public CourtResponse updateCourt(Long courtId, UpdateCourtRequest request) {
        Court court = requireCourt(courtId);
        Facility facility = requireFacility(court.getFacilityId());
        verifyFacilityOwnershipOrAdmin(facility, request.getOwnerId());
        validateHours(request.getOpensAt(), request.getClosesAt());

        court.setCourtName(request.getCourtName().trim());
        court.setPricePerSlot(request.getPricePerSlot());
        court.setSlotDurationMinutes(request.getSlotDurationMinutes());
        court.setOpensAt(request.getOpensAt());
        court.setClosesAt(request.getClosesAt());

        courtRepository.update(court);
        return CourtResponse.from(requireCourt(courtId));
    }

    @Transactional
    public void deleteCourt(Long courtId, Long ownerId) {
        Court court = requireCourt(courtId);
        Facility facility = requireFacility(court.getFacilityId());
        verifyFacilityOwnershipOrAdmin(facility, ownerId);
        courtRepository.softDelete(courtId);
    }

    @Transactional
    public List<CourtHourResponse> saveCourtHours(Long courtId, CourtHoursBulkRequest request) {
        Court court = requireCourt(courtId);
        Facility facility = requireFacility(court.getFacilityId());
        verifyFacilityOwnershipOrAdmin(facility, request.getOwnerId());

        List<CourtHour> rows = new ArrayList<>();
        for (CourtHourRequest hr : request.getHours()) {
            if (!hr.isClosed()) {
                validateHours(hr.getOpensAt(), hr.getClosesAt());
            }
            CourtHour entity = new CourtHour();
            entity.setCourtId(courtId);
            entity.setDayOfWeek(hr.getDayOfWeek());
            entity.setClosed(hr.isClosed());
            entity.setOpensAt(hr.isClosed() ? null : hr.getOpensAt());
            entity.setClosesAt(hr.isClosed() ? null : hr.getClosesAt());
            rows.add(entity);
        }

        courtHourRepository.upsertHours(courtId, rows);
        return getCourtHours(courtId);
    }

    @Transactional(readOnly = true)
    public List<CourtHourResponse> getCourtHours(Long courtId) {
        requireCourt(courtId);
        return courtHourRepository.findByCourtId(courtId)
                .stream()
                .map(CourtHourResponse::from)
                .toList();
    }

    @Transactional
    public CourtBlockResponse createBlock(Long courtId, CreateCourtBlockRequest request) {
        Court court = requireCourt(courtId);
        Facility facility = requireFacility(court.getFacilityId());
        verifyFacilityOwnershipOrAdmin(facility, request.getOwnerId());

        if (!request.getEndTime().isAfter(request.getStartTime())) {
            throw new IllegalArgumentException("Block end time must be after start time");
        }
        if (courtBlockRepository.existsOverlap(courtId, request.getStartTime(), request.getEndTime())) {
            throw new IllegalArgumentException("This time range overlaps with an existing maintenance block");
        }

        CourtBlock block = new CourtBlock();
        block.setCourtId(courtId);
        block.setStartTime(request.getStartTime());
        block.setEndTime(request.getEndTime());
        block.setReason(request.getReason().trim());
        block.setCreatedBy(request.getOwnerId());

        Long blockId = courtBlockRepository.save(block);
        return CourtBlockResponse.from(
                courtBlockRepository.findById(blockId)
                        .orElseThrow(() -> new ResourceNotFoundException("Court block not found"))
        );
    }

    @Transactional(readOnly = true)
    public List<CourtBlockResponse> getBlocks(Long courtId, LocalDateTime from, LocalDateTime to) {
        requireCourt(courtId);
        LocalDateTime start = from != null ? from : LocalDate.now().atStartOfDay();
        LocalDateTime end = to != null ? to : start.plusDays(30);
        if (!end.isAfter(start)) {
            throw new IllegalArgumentException("'to' must be after 'from'");
        }
        return courtBlockRepository.findOverlapping(courtId, start, end)
                .stream()
                .map(CourtBlockResponse::from)
                .toList();
    }

    @Transactional
    public void deleteBlock(Long courtId, Long blockId, Long ownerId) {
        Court court = requireCourt(courtId);
        Facility facility = requireFacility(court.getFacilityId());
        verifyFacilityOwnershipOrAdmin(facility, ownerId);

        CourtBlock block = courtBlockRepository.findById(blockId)
                .orElseThrow(() -> new ResourceNotFoundException("Court block not found with ID: " + blockId));
        if (!block.getCourtId().equals(courtId)) {
            throw new ResourceNotFoundException("Court block does not belong to court ID: " + courtId);
        }
        courtBlockRepository.softDelete(blockId);
    }

    @Transactional(readOnly = true)
    public SlotAvailabilityResponse getAvailability(Long courtId, LocalDate date) {
        Court court = requireCourt(courtId);
        int dayOfWeek = date.getDayOfWeek().getValue(); // 1=Monday ... 7=Sunday

        Optional<CourtHour> daySchedule = courtHourRepository.findByCourtIdAndDay(courtId, dayOfWeek);
        if (daySchedule.isPresent() && daySchedule.get().isClosed()) {
            return new SlotAvailabilityResponse(
                    court.getCourtId(),
                    court.getCourtName(),
                    date,
                    true,
                    court.getSlotDurationMinutes(),
                    Collections.emptyList()
            );
        }

        LocalTime opens = daySchedule.map(CourtHour::getOpensAt).orElse(court.getOpensAt());
        LocalTime closes = daySchedule.map(CourtHour::getClosesAt).orElse(court.getClosesAt());

        LocalDateTime dayStart = date.atTime(opens);
        LocalDateTime dayEnd = date.atTime(closes);
        LocalDateTime now = LocalDateTime.now();

        List<CourtBlock> blocks = courtBlockRepository.findOverlapping(courtId, dayStart, dayEnd);
        List<TimeRange> bookings = courtRepository.findBookedRanges(courtId, dayStart, dayEnd);

        List<TimeSlot> slots = new ArrayList<>();
        int duration = court.getSlotDurationMinutes();
        LocalDateTime cursor = dayStart;

        while (!cursor.plusMinutes(duration).isAfter(dayEnd)) {
            LocalDateTime slotEnd = cursor.plusMinutes(duration);
            LocalDateTime slotStart = cursor;

            CourtBlock overlappingBlock = blocks.stream()
                    .filter(b -> overlaps(slotStart, slotEnd, b.getStartTime(), b.getEndTime()))
                    .findFirst()
                    .orElse(null);

            boolean isBooked = bookings.stream()
                    .anyMatch(b -> overlaps(slotStart, slotEnd, b.startTime(), b.endTime()));

            SlotStatus status;
            String reason = null;
            if (overlappingBlock != null) {
                status = SlotStatus.BLOCKED;
                reason = overlappingBlock.getReason();
            } else if (isBooked) {
                status = SlotStatus.BOOKED;
            } else if (!slotStart.isAfter(now)) {
                status = SlotStatus.PAST;
            } else {
                status = SlotStatus.AVAILABLE;
            }

            slots.add(new TimeSlot(slotStart, slotEnd, court.getPricePerSlot(), status, reason));
            cursor = slotEnd;
        }

        return new SlotAvailabilityResponse(
                court.getCourtId(),
                court.getCourtName(),
                date,
                false,
                duration,
                slots
        );
    }

    private boolean overlaps(
            LocalDateTime aStart,
            LocalDateTime aEnd,
            LocalDateTime bStart,
            LocalDateTime bEnd
    ) {
        return aStart.isBefore(bEnd) && bStart.isBefore(aEnd);
    }

    private Court requireCourt(Long courtId) {
        return courtRepository.findById(courtId)
                .orElseThrow(() -> new ResourceNotFoundException("Court not found with ID: " + courtId));
    }

    private Facility requireFacility(Long facilityId) {
        return facilityRepository.findById(facilityId)
                .orElseThrow(() -> new ResourceNotFoundException("Facility not found with ID: " + facilityId));
    }

    private void verifyFacilityOwnershipOrAdmin(Facility facility, Long requesterId) {
        String role = userRepository.findRoleById(requesterId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found or inactive with ID: " + requesterId));

        boolean isAdmin = "ADMIN".equalsIgnoreCase(role);
        boolean isOwner = "OWNER".equalsIgnoreCase(role) && facility.getOwnerId().equals(requesterId);
        if (!isAdmin && !isOwner) {
            throw new ForbiddenOperationException("Only the facility owner or an admin can manage courts");
        }
    }

    private void validateHours(LocalTime opensAt, LocalTime closesAt) {
        if (opensAt == null || closesAt == null || !closesAt.isAfter(opensAt)) {
            throw new IllegalArgumentException("Closing time must be after opening time");
        }
    }
}