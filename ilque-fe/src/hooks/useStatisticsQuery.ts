import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  dailyStatisticsQueryKey,
  fetchDailyStatistics,
  monthlyStatisticsQueryKey,
  fetchMonthlyStatistics,
  weeklyStatisticsQueryKey,
  fetchWeeklyStatistics,
  type DailyStatisticsQueryParams,
  type MonthlyStatisticsQueryParams,
  type WeeklyStatisticsQueryParams,
} from '../services/statisticsService';

export function useDailyStatisticsQuery(params: DailyStatisticsQueryParams, enabled = true) {
  return useQuery({
    queryKey: dailyStatisticsQueryKey(params),
    queryFn: ({ signal }) => fetchDailyStatistics(params, signal),
    enabled: enabled && params.date !== '',
    placeholderData: keepPreviousData,
  });
}

export function useWeeklyStatisticsQuery(params: WeeklyStatisticsQueryParams) {
  return useQuery({
    queryKey: weeklyStatisticsQueryKey(params),
    queryFn: ({ signal }) => fetchWeeklyStatistics(params, signal),
    enabled: params.startDate !== '',
    placeholderData: keepPreviousData,
  });
}

export function useMonthlyStatisticsQuery(params: MonthlyStatisticsQueryParams) {
  return useQuery({
    queryKey: monthlyStatisticsQueryKey(params),
    queryFn: ({ signal }) => fetchMonthlyStatistics(params, signal),
    enabled: params.month !== '',
    placeholderData: keepPreviousData,
  });
}
