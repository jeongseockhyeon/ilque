/** @vitest-environment happy-dom */

import { act, createElement, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QuestManagementPage } from './QuestManagementPage';

const mocks = vi.hoisted(() => ({
  update: vi.fn(),
  pendingUpdate: null as Promise<unknown> | null,
}));

const quest = {
  questId: 1,
  title: '일일 게임 퀘스트',
  description: null,
  questType: 'CHECK' as const,
  recurrenceType: 'DAILY' as const,
  difficulty: 'NORMAL' as const,
  categoryId: 10,
  resetPolicyId: 20,
  customDays: [],
  targetCount: 1,
  targetTimeMinutes: null,
  baseExp: 20,
  expPerMinute: 1,
  active: true,
};

const questDetail = {
  ...quest,
  category: { categoryId: 10, name: '게임', description: null, active: true },
  resetPolicy: {
    resetPolicyId: 20,
    name: '매일 05시',
    resetType: 'DAILY' as const,
    resetTime: '05:00:00',
    timezone: 'Asia/Seoul',
    weekStartDay: null,
    active: true,
    interval: null,
    intervalUnit: null,
  },
};

vi.mock('../../../hooks/useQuestsQuery', () => ({
  useQuestsQuery: () => ({ data: [quest], isLoading: false, isError: false, refetch: vi.fn() }),
}));

vi.mock('../../../hooks/useQuestQuery', () => ({
  useQuestQuery: () => ({ data: questDetail, isLoading: false, isError: false, refetch: vi.fn() }),
}));

vi.mock('../../../hooks/useCalendarManagementQuery', () => ({
  useCategoriesQuery: () => ({ data: [{ categoryId: 10, name: '게임', active: true }], isLoading: false, isError: false, refetch: vi.fn() }),
}));

vi.mock('../../../hooks/useResetPolicyQuery', () => ({
  useResetPoliciesQuery: () => ({ data: [questDetail.resetPolicy], isLoading: false, isError: false, refetch: vi.fn() }),
}));

vi.mock('../../../hooks/useQuestMutation', () => ({
  useQuestMutation: () => {
    const [isPending, setIsPending] = useState(false);
    return {
      update: {
        isPending,
        error: null,
        reset: vi.fn(),
        mutateAsync: async (variables: unknown) => {
          mocks.update(variables);
          setIsPending(true);
          try {
            return await mocks.pendingUpdate;
          } finally {
            setIsPending(false);
          }
        },
      },
    };
  },
}));

vi.mock('./QuestCreateModal', () => ({ QuestCreateModal: () => null }));

function findButton(container: HTMLElement, label: string): HTMLButtonElement {
  const button = Array.from(container.querySelectorAll('button'))
    .find((candidate) => candidate.textContent?.includes(label));
  if (!(button instanceof HTMLButtonElement)) throw new Error(`${label} 버튼을 찾지 못했습니다.`);
  return button;
}

describe('QuestManagementPage 저장 중 중복 요청 방지', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    mocks.update.mockReset();
    mocks.pendingUpdate = new Promise(() => undefined);
    container = document.createElement('div');
    document.body.append(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
  });

  it('Quest 저장 요청이 진행 중이면 연속 입력해도 요청을 한 번만 보낸다', async () => {
    root = createRoot(container);
    await act(async () => root.render(createElement(QuestManagementPage)));

    await act(async () => findButton(container, '수정').click());
    await act(async () => findButton(container, 'Quest 저장').click());

    expect(mocks.update).toHaveBeenCalledTimes(1);
    expect(mocks.update.mock.calls[0]?.[0]).toMatchObject({ questId: 1 });

    const pendingButton = findButton(container, '저장 중');
    expect(pendingButton.disabled).toBe(true);
    expect(pendingButton.textContent).toContain('저장 중');

    await act(async () => pendingButton.click());

    expect(mocks.update).toHaveBeenCalledTimes(1);
  });
});
