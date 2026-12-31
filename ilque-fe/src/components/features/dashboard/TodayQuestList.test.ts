import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { TodayQuestList } from './TodayQuestList';

const mocks = vi.hoisted(() => ({ today: vi.fn() }));

vi.mock('../../../hooks/useTodayQuery', () => ({ useTodayQuery: mocks.today }));
vi.mock('../../../hooks/useCalendarManagementQuery', () => ({
  useCategoriesQuery: () => ({ data: [], isLoading: false, isError: false }),
}));
vi.mock('../../../hooks/useExecutionMutation', () => ({
  useExecutionMutation: () => ({ isPending: () => false, getError: () => null, clearError: vi.fn(), complete: vi.fn(), skip: vi.fn() }),
}));
vi.mock('../quest/QuestCreateModal', () => ({ QuestCreateModal: () => null }));

function renderToday(query: object): string {
  mocks.today.mockReturnValue({ isLoading: false, isError: false, isFetching: false, refetch: vi.fn(), ...query });
  return renderToStaticMarkup(createElement(TodayQuestList));
}

describe('Today Quest 상태 표시', () => {
  it('로딩과 오류 상태를 구분한다', () => {
    expect(renderToday({ isLoading: true })).toContain('오늘의 Quest를 불러오는 중');
    const error = renderToday({ isError: true, error: new Error('조회 실패') });
    expect(error).toContain('조회 실패');
    expect(error).toContain('다시 시도');
    expect(error).not.toContain('오늘의 Quest를 불러오는 중');
  });

  it('빈 결과와 정책 수정 경고를 함께 표시한다', () => {
    const html = renderToday({ data: { executions: [], warnings: [
      { questId: 7, title: '기존 Quest', message: '정책 조합 오류' },
    ] } });
    expect(html).toContain('오늘 수행할 Quest가 없습니다.');
    expect(html).toContain('기존 Quest (#7)');
    expect(html).toContain('정책 조합 오류');
    expect(html).toContain('role="alert"');
  });

  it('정상 목록과 경고를 함께 표시한다', () => {
    const html = renderToday({ data: { executions: [{
      questExecutionId: 1, questId: 1, categoryId: null, originalQuestId: 1,
      questTitleSnapshot: '정상 Quest', questTypeSnapshot: 'CHECK', status: 'PENDING',
      periodStart: '2026-01-01T00:00:00Z', periodEnd: null, targetCount: 1,
      actualCount: null, targetDuration: null, actualDuration: null,
    }], warnings: [{ questId: 7, title: '기존 Quest', message: '정책 조합 오류' }] } });
    expect(html).toContain('정상 Quest');
    expect(html).toContain('기존 Quest (#7)');
  });
});
