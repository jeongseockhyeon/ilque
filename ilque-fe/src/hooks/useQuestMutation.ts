import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { QuestRequest, QuestResponse } from '../api/types';
import { createQuest, questReferencesQueryKey, questsQueryKey } from '../services/questService';

export function useQuestMutation() {
  const queryClient = useQueryClient();

  const create = useMutation<QuestResponse, Error, QuestRequest>({
    mutationFn: createQuest,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: questsQueryKey }),
        queryClient.invalidateQueries({ queryKey: questReferencesQueryKey }),
      ]);
    },
  });

  return { create };
}
