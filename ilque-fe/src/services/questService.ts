import { get, patch, post } from '../api/client';
import type {
  QuestDetailResponse,
  QuestPatchRequest,
  QuestReferenceResponse,
  QuestRequest,
  QuestResponse,
} from '../api/types';

export const questsQueryKey = ['quests'] as const;
export const questReferencesQueryKey = ['quest-references'] as const;
export const questDetailQueryKey = (questId: number) => ['quests', questId] as const;

export async function fetchQuests(signal?: AbortSignal): Promise<QuestResponse[]> {
  const [activeQuests, inactiveQuests] = await Promise.all([
    get<QuestResponse[]>('/quests', { signal }),
    get<QuestResponse[]>('/quests/inactive', { signal }),
  ]);
  return [...activeQuests, ...inactiveQuests];
}

export function fetchQuest(questId: number, signal?: AbortSignal): Promise<QuestDetailResponse> {
  return get<QuestDetailResponse>(`/quests/${questId}`, { signal });
}

export function updateQuest(questId: number, request: QuestPatchRequest): Promise<QuestResponse> {
  return patch<QuestResponse>(`/quests/${questId}`, request);
}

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
