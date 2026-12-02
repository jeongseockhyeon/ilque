package com.ilque.domain.statistics.dto;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;

public record MonthlyStatisticsResponse(
        YearMonth month,
        StatisticsSummary summary,
        List<StatisticsDayResponse> days,
        LocalDate mostCompletedDate
) {
}
