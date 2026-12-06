package com.ilque.domain.statistics.dto;

import java.time.DayOfWeek;
import java.time.LocalDate;

public record StatisticsDayResponse(
        LocalDate date,
        DayOfWeek dayOfWeek,
        long completedCount,
        long skippedCount,
        long missedCount,
        long restDayCount,
        long earnedExp
) {
}
