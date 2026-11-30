import { useQuery } from '@tanstack/react-query';
import { fetchHistory, historyQueryKey, type HistoryQueryParams } from '../services/historyService';

export function useHistoryQuery(params: HistoryQueryParams) {
  return useQuery({
    queryKey: historyQueryKey(params),
    queryFn: ({ signal }) => fetchHistory(params, signal),
    enabled: params.from !== '' && params.to !== '',
  });
}
