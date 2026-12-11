import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { QuestPatchRequest, QuestRequest, QuestResponse } from '../api/types';
import {
  createQuest,
  questDetailQueryKey,
  questReferencesQueryKey,
  questsQueryKey,
  updateQuest,
} from '../services/questService';
import { todayQueryKey } from '../services/todayService';

export function useQuestMutation() {
  const queryClient = useQueryClient();

  const invalidateQuestQueries = async (questId?: number) => {
    const queries = [
      queryClient.invalidateQueries({ queryKey: questsQueryKey }),
      queryClient.invalidateQueries({ queryKey: questReferencesQueryKey }),
      queryClient.invalidateQueries({ queryKey: todayQueryKey }),
    ];
    if (questId !== undefined) {
      queries.push(queryClient.invalidateQueries({ queryKey: questDetailQueryKey(questId) }));
    }
    await Promise.all(queries);
  };

  const create = useMutation<QuestResponse, Error, QuestRequest>({
    mutationFn: createQuest,
    onSuccess: () => invalidateQuestQueries(),
  });

  const update = useMutation<
    QuestResponse,
    Error,
    { questId: number; request: QuestPatchRequest }
  >({
    mutationFn: ({ questId, request }) => updateQuest(questId, request),
    onSuccess: (_response, variables) => invalidateQuestQueries(variables.questId),
  });

  return { create, update };
}
