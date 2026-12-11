import { useQuery } from '@tanstack/react-query';
import { fetchQuests, questsQueryKey } from '../services/questService';

export function useQuestsQuery() {
  return useQuery({
    queryKey: questsQueryKey,
    queryFn: ({ signal }) => fetchQuests(signal),
  });
}
