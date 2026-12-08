import { get, post } from '../api/client';
import type { QuestReferenceResponse, QuestRequest, QuestResponse } from '../api/types';

export const questsQueryKey = ['quests'] as const;
export const questReferencesQueryKey = ['quest-references'] as const;

function fetchActiveQuests(signal?: AbortSignal): Promise<QuestReferenceResponse[]> {
  return get<QuestReferenceResponse[]>('/quests', { signal });
}

function fetchInactiveQuests(signal?: AbortSignal): Promise<QuestReferenceResponse[]> {
  return get<QuestReferenceResponse[]>('/quests/inactive', { signal });
}

export async function fetchQuestReferences(signal?: AbortSignal): Promise<QuestReferenceResponse[]> {
  const [activeQuests, inactiveQuests] = await Promise.all([
    fetchActiveQuests(signal),
    fetchInactiveQuests(signal),
  ]);
  return [...activeQuests, ...inactiveQuests];
}

export function createQuest(request: QuestRequest): Promise<QuestResponse> {
  return post<QuestResponse>('/quests', request);
}
