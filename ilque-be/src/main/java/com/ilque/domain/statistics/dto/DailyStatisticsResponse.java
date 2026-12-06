package com.ilque.domain.statistics.dto;

import com.ilque.domain.execution.dto.QuestExecutionResponse;

import java.time.LocalDate;
import java.util.List;

public record DailyStatisticsResponse(
        LocalDate date,
        StatisticsSummary summary,
        List<QuestExecutionResponse> executions
) {
}
