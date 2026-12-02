package com.ilque.domain.statistics.service;

import com.ilque.domain.execution.dto.QuestExecutionResponse;
import com.ilque.domain.execution.entity.ExecutionStatus;
import com.ilque.domain.execution.entity.QuestExecution;
import com.ilque.domain.execution.repository.QuestExecutionRepository;
import com.ilque.domain.statistics.dto.DailyStatisticsResponse;
import com.ilque.domain.statistics.dto.MonthlyStatisticsResponse;
import com.ilque.domain.statistics.dto.StatisticsDayResponse;
import com.ilque.domain.statistics.dto.StatisticsSummary;
import com.ilque.domain.statistics.dto.WeeklyStatisticsResponse;
import com.ilque.domain.user.entity.User;
import com.ilque.domain.user.entity.UserStatisticsSummary;
import com.ilque.domain.user.repository.UserStatisticsSummaryRepository;
import com.ilque.domain.user.service.UserService;
import com.ilque.global.error.BadRequestException;
import com.ilque.global.error.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class StatisticsService {

    private static final ZoneId STATISTICS_TIME_ZONE = ZoneId.of("Asia/Seoul");
    private static final List<ExecutionStatus> FINAL_STATUSES = List.of(
            ExecutionStatus.COMPLETED,
            ExecutionStatus.SKIPPED,
            ExecutionStatus.MISSED,
            ExecutionStatus.REST_DAY);

    private final UserService userService;
    private final QuestExecutionRepository questExecutionRepository;
    private final UserStatisticsSummaryRepository summaryRepository;

    @Transactional(readOnly = true)
    public DailyStatisticsResponse findDaily(LocalDate date) {
        requireDate(date, "date");
        Instant from = startOfDay(date);
        Instant to = startOfDay(date.plusDays(1));
        List<QuestExecution> executions = findExecutions(from, to);

        return new DailyStatisticsResponse(
                date,
                summarize(executions),
                executions.stream().map(QuestExecutionResponse::from).toList());
    }

    @Transactional(readOnly = true)
    public WeeklyStatisticsResponse findWeekly(LocalDate weekStartDate) {
        requireDate(weekStartDate, "startDate");
        if (weekStartDate.getDayOfWeek() != DayOfWeek.MONDAY) {
            throw new BadRequestException("startDate는 월요일이어야 합니다.");
        }

        LocalDate weekEndExclusive = weekStartDate.plusWeeks(1);
        List<QuestExecution> executions = findExecutions(
                startOfDay(weekStartDate),
                startOfDay(weekEndExclusive));

        return new WeeklyStatisticsResponse(
                weekStartDate,
                weekEndExclusive.minusDays(1),
                summarize(executions),
                dailyBreakdown(weekStartDate, weekEndExclusive, executions));
    }

    @Transactional(readOnly = true)
    public MonthlyStatisticsResponse findMonthly(String monthValue) {
        YearMonth month = parseMonth(monthValue);
        LocalDate monthStart = month.atDay(1);
        LocalDate monthEndExclusive = month.plusMonths(1).atDay(1);
        List<QuestExecution> executions = findExecutions(
                startOfDay(monthStart),
                startOfDay(monthEndExclusive));
        List<StatisticsDayResponse> days = dailyBreakdown(monthStart, monthEndExclusive, executions);

        LocalDate mostCompletedDate = days.stream()
                .filter(day -> day.completedCount() > 0)
                .sorted(Comparator.comparingLong(StatisticsDayResponse::completedCount)
                        .reversed()
                        .thenComparing(StatisticsDayResponse::date))
                .findFirst()
                .map(StatisticsDayResponse::date)
                .orElse(null);

        return new MonthlyStatisticsResponse(
                month,
                summarize(executions),
                days,
                mostCompletedDate);
    }

    private List<QuestExecution> findExecutions(Instant from, Instant to) {
        User user = userService.findLocalUser()
                .orElseThrow(() -> new ResourceNotFoundException("Local User를 찾을 수 없습니다."));
        return questExecutionRepository
                .findAllByQuest_User_UserIdAndPeriodStartGreaterThanEqualAndPeriodStartLessThanAndStatusInOrderByPeriodStartAsc(
                        user.getUserId(), from, to, FINAL_STATUSES);
    }

    private StatisticsSummary summarize(List<QuestExecution> executions) {
        long completedCount = countByStatus(executions, ExecutionStatus.COMPLETED);
        long skippedCount = countByStatus(executions, ExecutionStatus.SKIPPED);
        long missedCount = countByStatus(executions, ExecutionStatus.MISSED);
        long restDayCount = countByStatus(executions, ExecutionStatus.REST_DAY);
        long decidedCount = completedCount + skippedCount + missedCount;
        double completionRate = decidedCount == 0
                ? 0.0
                : (double) completedCount / decidedCount * 100.0;
        long earnedExp = executions.stream()
                .map(QuestExecution::getEarnedExp)
                .filter(Objects::nonNull)
                .mapToLong(Integer::longValue)
                .sum();
        UserStatisticsSummary summary = currentSummary();

        return new StatisticsSummary(
                executions.size(),
                completedCount,
                skippedCount,
                missedCount,
                restDayCount,
                earnedExp,
                completionRate,
                summary == null ? 0 : summary.getCurrentStreak(),
                summary == null ? 0 : summary.getLongestStreak());
    }

    private List<StatisticsDayResponse> dailyBreakdown(
            LocalDate from,
            LocalDate toExclusive,
            List<QuestExecution> executions
    ) {
        Map<LocalDate, List<QuestExecution>> executionsByDate = executions.stream()
                .collect(Collectors.groupingBy(
                        execution -> execution.getPeriodStart().atZone(STATISTICS_TIME_ZONE).toLocalDate()));
        List<StatisticsDayResponse> days = new ArrayList<>();
        for (LocalDate date = from; date.isBefore(toExclusive); date = date.plusDays(1)) {
            List<QuestExecution> dayExecutions = executionsByDate.getOrDefault(date, List.of());
            days.add(new StatisticsDayResponse(
                    date,
                    date.getDayOfWeek(),
                    countByStatus(dayExecutions, ExecutionStatus.COMPLETED),
                    countByStatus(dayExecutions, ExecutionStatus.SKIPPED),
                    countByStatus(dayExecutions, ExecutionStatus.MISSED),
                    countByStatus(dayExecutions, ExecutionStatus.REST_DAY),
                    dayExecutions.stream()
                            .map(QuestExecution::getEarnedExp)
                            .filter(Objects::nonNull)
                            .mapToLong(Integer::longValue)
                            .sum()));
        }
        return days;
    }

    private UserStatisticsSummary currentSummary() {
        return userService.findLocalUser()
                .flatMap(user -> summaryRepository.findByUser_UserId(user.getUserId()))
                .orElse(null);
    }

    private static long countByStatus(List<QuestExecution> executions, ExecutionStatus status) {
        return executions.stream().filter(execution -> execution.getStatus() == status).count();
    }

    private static Instant startOfDay(LocalDate date) {
        return date.atStartOfDay(STATISTICS_TIME_ZONE).toInstant();
    }

    private static void requireDate(LocalDate date, String fieldName) {
        if (date == null) {
            throw new BadRequestException(fieldName + "은(는) 필수입니다.");
        }
    }

    private static YearMonth parseMonth(String value) {
        if (value == null || value.isBlank()) {
            throw new BadRequestException("month는 필수입니다.");
        }
        try {
            return YearMonth.parse(value);
        } catch (DateTimeParseException exception) {
            throw new BadRequestException("month는 YYYY-MM 형식이어야 합니다.");
        }
    }
}
