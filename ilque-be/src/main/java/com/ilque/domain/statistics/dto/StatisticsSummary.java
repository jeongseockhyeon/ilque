package com.ilque.domain.statistics.dto;

public record StatisticsSummary(
        long totalCount,
        long completedCount,
        long skippedCount,
        long missedCount,
        long restDayCount,
        long earnedExp,
        double completionRate,
        int currentStreak,
        int longestStreak
) {
}
