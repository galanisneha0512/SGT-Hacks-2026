package com.quickcourt.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalTime;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class CourtHour {
    private Long courtHoursId;
    private Long courtId;
    private Integer dayOfWeek; // 1=Monday ... 7=Sunday
    private LocalTime opensAt;
    private LocalTime closesAt;
    private boolean closed;
}