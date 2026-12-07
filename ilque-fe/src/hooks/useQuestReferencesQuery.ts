import { useQuery } from '@tanstack/react-query';
import { fetchQuestReferences, questReferencesQueryKey } from '../services/questService';

export function useQuestReferencesQuery() {
  return useQuery({
    queryKey: questReferencesQueryKey,
    queryFn: ({ signal }) => fetchQuestReferences(signal),
  });
}
