import { useQuery } from '@tanstack/react-query';
import { fetchQuest, questDetailQueryKey } from '../services/questService';

export function useQuestQuery(questId: number | null) {
  return useQuery({
    queryKey: questId === null ? ['quests', 'detail', 'disabled'] : questDetailQueryKey(questId),
    queryFn: ({ signal }) => fetchQuest(questId as number, signal),
    enabled: questId !== null,
  });
}
