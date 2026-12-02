package com.ilque.domain.statistics.dto;

import java.time.LocalDate;
import java.util.List;

public record WeeklyStatisticsResponse(
        LocalDate weekStartDate,
        LocalDate weekEndDate,
        StatisticsSummary summary,
        List<StatisticsDayResponse> days
) {
}
