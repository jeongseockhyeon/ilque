package com.ilque.domain.statistics.controller;

import com.ilque.domain.statistics.dto.DailyStatisticsResponse;
import com.ilque.domain.statistics.dto.MonthlyStatisticsResponse;
import com.ilque.domain.statistics.dto.WeeklyStatisticsResponse;
import com.ilque.domain.statistics.service.StatisticsService;
import com.ilque.global.response.ApiResponseEnvelope;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/statistics")
@RequiredArgsConstructor
public class StatisticsController {

    private final StatisticsService statisticsService;

    @GetMapping("/today")
    public ApiResponseEnvelope<DailyStatisticsResponse> today(@RequestParam LocalDate date) {
        return ApiResponseEnvelope.success(statisticsService.findDaily(date));
    }

    @GetMapping("/week")
    public ApiResponseEnvelope<WeeklyStatisticsResponse> week(@RequestParam LocalDate startDate) {
        return ApiResponseEnvelope.success(statisticsService.findWeekly(startDate));
    }

    @GetMapping("/month")
    public ApiResponseEnvelope<MonthlyStatisticsResponse> month(@RequestParam String month) {
        return ApiResponseEnvelope.success(statisticsService.findMonthly(month));
    }
}
