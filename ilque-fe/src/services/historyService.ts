import { get } from '../api/client';
import type { QuestExecutionHistoryResponse } from '../api/types';

export interface HistoryQueryParams {
  from: string;
  to: string;
  page: number;
  size: 10 | 20 | 30 | 50;
}

export const historyQueryKey = (params: HistoryQueryParams) => [
  'history',
  params.from,
  params.to,
  params.page,
  params.size,
] as const;

export function fetchHistory(
  params: HistoryQueryParams,
  signal?: AbortSignal,
): Promise<QuestExecutionHistoryResponse> {
  const query = new URLSearchParams({
    from: params.from,
    to: params.to,
    page: String(params.page),
    size: String(params.size),
  });

  return get<QuestExecutionHistoryResponse>(`/executions/history?${query.toString()}`, { signal });
}
