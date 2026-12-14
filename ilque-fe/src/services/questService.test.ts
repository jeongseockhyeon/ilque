import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_API_BASE_URL, setApiBaseUrl } from '../api/client';
import type { QuestPatchRequest } from '../api/types';
import { fetchQuest, fetchQuests, updateQuest } from './questService';

const TIMESTAMP = '2026-10-06T14:00:00Z';

function successEnvelope<T>(data: T): string {
  return JSON.stringify({ success: true, data, error: null, timestamp: TIMESTAMP });
}

afterEach(() => {
  vi.unstubAllGlobals();
  setApiBaseUrl(DEFAULT_API_BASE_URL);
});

describe('Quest Service', () => {
  it('Quest 상세 조회 API를 호출한다', async () => {
    const fetchMock = vi.fn(async () => new Response(successEnvelope({ questId: 36 }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchQuest(36)).resolves.toEqual({ questId: 36 });

    expect(fetchMock).toHaveBeenCalledWith(
      `${DEFAULT_API_BASE_URL}/quests/36`,
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('활성·비활성 Quest 목록을 하나의 목록으로 합친다', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(successEnvelope([{ questId: 1, active: true }]), { status: 200 }))
      .mockResolvedValueOnce(new Response(successEnvelope([{ questId: 2, active: false }]), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchQuests()).resolves.toEqual([
      { questId: 1, active: true },
      { questId: 2, active: false },
    ]);

    expect(fetchMock).toHaveBeenCalledWith(
      `${DEFAULT_API_BASE_URL}/quests`,
      expect.objectContaining({ method: 'GET' }),
    );
    expect(fetchMock).toHaveBeenCalledWith(
      `${DEFAULT_API_BASE_URL}/quests/inactive`,
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('Quest 수정 API에 부분 수정 요청과 PATCH 메서드를 전달한다', async () => {
    const fetchMock = vi.fn(async () => new Response(successEnvelope({ questId: 36, active: false }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const request: QuestPatchRequest = {
      title: '수정된 Quest',
      customDays: ['MONDAY', 'WEDNESDAY'],
      active: false,
    };

    await expect(updateQuest(36, request)).resolves.toEqual({ questId: 36, active: false });

    expect(fetchMock).toHaveBeenCalledWith(
      `${DEFAULT_API_BASE_URL}/quests/36`,
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify(request),
      }),
    );
  });
});
