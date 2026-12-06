import { get } from '../api/client';
import type {
  DailyStatisticsResponse,
  MonthlyStatisticsResponse,
  WeeklyStatisticsResponse,
} from '../api/types';

export interface DailyStatisticsQueryParams {
  date: string;
}

export interface WeeklyStatisticsQueryParams {
  startDate: string;
}

export interface MonthlyStatisticsQueryParams {
  month: string;
}

export const dailyStatisticsQueryKey = (params: DailyStatisticsQueryParams) => [
  'statistics',
  'daily',
  params.date,
] as const;

export const weeklyStatisticsQueryKey = (params: WeeklyStatisticsQueryParams) => [
  'statistics',
  'weekly',
  params.startDate,
] as const;

export const monthlyStatisticsQueryKey = (params: MonthlyStatisticsQueryParams) => [
  'statistics',
  'monthly',
  params.month,
] as const;

export function fetchDailyStatistics(
  params: DailyStatisticsQueryParams,
  signal?: AbortSignal,
): Promise<DailyStatisticsResponse> {
  const query = new URLSearchParams({ date: params.date });
  return get<DailyStatisticsResponse>(`/statistics/today?${query.toString()}`, { signal });
}

export function fetchWeeklyStatistics(
  params: WeeklyStatisticsQueryParams,
  signal?: AbortSignal,
): Promise<WeeklyStatisticsResponse> {
  const query = new URLSearchParams({ startDate: params.startDate });
  return get<WeeklyStatisticsResponse>(`/statistics/week?${query.toString()}`, { signal });
}

export function fetchMonthlyStatistics(
  params: MonthlyStatisticsQueryParams,
  signal?: AbortSignal,
): Promise<MonthlyStatisticsResponse> {
  const query = new URLSearchParams({ month: params.month });
  return get<MonthlyStatisticsResponse>(`/statistics/month?${query.toString()}`, { signal });
}
