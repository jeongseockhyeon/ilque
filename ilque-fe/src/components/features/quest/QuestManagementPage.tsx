import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Edit3, Power } from 'lucide-react';
import type { QuestResponse } from '../../../api/types';
import { ErrorState, EmptyState, LoadingState } from '../../common/DataState';
import { useQuestMutation } from '../../../hooks/useQuestMutation';
import { useQuestQuery } from '../../../hooks/useQuestQuery';
import { useQuestsQuery } from '../../../hooks/useQuestsQuery';
import { useCategoriesQuery } from '../../../hooks/useCalendarManagementQuery';
import { useResetPoliciesQuery } from '../../../hooks/useResetPolicyQuery';
import { QuestEditForm } from './QuestEditForm';
import { toQuestFormErrors } from './questCreateRequest';
import { QuestCreateModal } from './QuestCreateModal';

import './QuestManagementPage.css';

type QuestFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';
type CategoryFilter = 'ALL' | 'UNCATEGORIZED' | `CATEGORY:${number}`;

const questTypeLabels = { CHECK: '체크형', TIME_BASED: '시간형' } as const;
const recurrenceLabels = { ONCE: '한 번', DAILY: '매일', WEEKLY: '매주', CUSTOM: '요일 지정' } as const;

function questSummary(quest: QuestResponse): string {
  const target = quest.questType === 'CHECK'
    ? `${quest.targetCount ?? '-'}회`
    : `${quest.targetTimeMinutes ?? '-'}분`;
  return `${questTypeLabels[quest.questType]} · ${recurrenceLabels[quest.recurrenceType]} · 목표 ${target}`;
}

function groupKey(categoryId: number | null): string {
  return categoryId === null ? 'UNCATEGORIZED' : `CATEGORY:${categoryId}`;
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

export function QuestManagementPage() {
  const questsQuery = useQuestsQuery();
  const [filter, setFilter] = useState<QuestFilter>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('ALL');
  const [selectedQuestId, setSelectedQuestId] = useState<number | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const mutation = useQuestMutation();
  const categoriesQuery = useCategoriesQuery();
  const resetPoliciesQuery = useResetPoliciesQuery();
  const selectedQuestQuery = useQuestQuery(selectedQuestId);
  const quests = questsQuery.data ?? [];
  const statusFilteredQuests = useMemo(() => quests.filter((quest) => filter === 'ALL' || (filter === 'ACTIVE' ? quest.active : !quest.active)), [filter, quests]);
  const filteredQuests = useMemo(() => statusFilteredQuests.filter((quest) => {
    if (categoryFilter === 'ALL') return true;
    if (categoryFilter === 'UNCATEGORIZED') return quest.categoryId === null;
    return quest.categoryId === Number(categoryFilter.slice('CATEGORY:'.length));
  }), [categoryFilter, statusFilteredQuests]);
  const categoryNames = useMemo(() => new Map((categoriesQuery.data ?? []).map((category) => [category.categoryId, category.name])), [categoriesQuery.data]);
  const resetPolicyNames = useMemo(() => new Map((resetPoliciesQuery.data ?? []).map((policy) => [policy.resetPolicyId, policy.name])), [resetPoliciesQuery.data]);
  const groupedQuests = useMemo(() => {
    const groups = new Map<string, QuestResponse[]>();
    for (const quest of filteredQuests) {
      const key = groupKey(quest.categoryId);
      const current = groups.get(key) ?? [];
      current.push(quest);
      groups.set(key, current);
    }
    return [...groups.entries()].sort(([left], [right]) => {
      if (left === 'UNCATEGORIZED') return 1;
      if (right === 'UNCATEGORIZED') return -1;
      return (categoryNames.get(Number(left.slice('CATEGORY:'.length))) ?? left)
        .localeCompare(categoryNames.get(Number(right.slice('CATEGORY:'.length))) ?? right, 'ko');
    });
  }, [categoryNames, filteredQuests]);

  useEffect(() => {
    setSelectedQuestId((current) => {
      if (current !== null && filteredQuests.some((quest) => quest.questId === current)) return current;
      return filteredQuests[0]?.questId ?? null;
    });
  }, [quests, filteredQuests]);

  useEffect(() => {
    setIsEditing(false);
    setIsDirty(false);
  }, [selectedQuestId]);

  const selectedQuest = selectedQuestQuery.data;

  const handleEditSubmit = async (request: Parameters<typeof mutation.update.mutateAsync>[0]['request']) => {
    if (selectedQuestId === null || mutation.update.isPending) return;
    await mutation.update.mutateAsync({ questId: selectedQuestId, request });
    setIsEditing(false);
    setIsDirty(false);
    setShowSuccess(true);
  };

  const handleToggleActive = async () => {
    if (selectedQuest === undefined || mutation.update.isPending) return;
    await mutation.update.mutateAsync({ questId: selectedQuest.questId, request: { active: !selectedQuest.active } });
    setShowSuccess(true);
  };

  const handleBack = () => {
    if (isDirty && !window.confirm('작성 중인 변경 사항이 있습니다. 화면을 나가시겠습니까?')) return;
    setIsEditing(false);
    setIsDirty(false);
    mutation.update.reset();
  };

  return (
    <section className="quest-management-page" aria-labelledby="quest-management-title">
      <header className="quest-management-page__header">
        <div>
          <span className="page-placeholder__eyebrow">GAME QUEST</span>
          <h2 id="quest-management-title">Game Quest</h2>
          <p>게임별 Category와 ResetPolicy를 연결한 Quest를 관리하세요.</p>
        </div>
        <QuestCreateModal context="game" />
      </header>

      {showSuccess && <p className="quest-management-page__success" role="status"><CheckCircle2 aria-hidden="true" size={16} /> Quest가 저장되었습니다.</p>}

      {questsQuery.isLoading ? <LoadingState message="Quest 목록을 불러오는 중입니다." /> : questsQuery.isError ? (
        <ErrorState message={errorMessage(questsQuery.error, 'Quest 목록을 불러오지 못했습니다.')} onRetry={() => void questsQuery.refetch()} retrying={questsQuery.isFetching} />
      ) : quests.length === 0 ? <EmptyState message="등록된 Quest가 없습니다. Quest를 추가해 보세요." /> : (
        <div className="quest-management-page__workspace">
          <aside className="quest-management-page__list-panel" aria-label="Quest 목록">
            <div className="quest-management-page__list-toolbar">
              <strong>Quest 목록</strong>
              <span>{filteredQuests.length}개</span>
            </div>
            <div className="quest-management-page__filters" role="group" aria-label="Quest 상태 필터">
              {(['ALL', 'ACTIVE', 'INACTIVE'] as QuestFilter[]).map((value) => (
                <button key={value} type="button" className={filter === value ? 'is-selected' : ''} aria-pressed={filter === value} onClick={() => setFilter(value)}>
                  {value === 'ALL' ? '전체' : value === 'ACTIVE' ? '활성' : '비활성'}
                </button>
              ))}
            </div>
            <label className="quest-management-page__category-filter" htmlFor="quest-category-filter">
              <span>Category</span>
              <select
                id="quest-category-filter"
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value as CategoryFilter)}
                disabled={categoriesQuery.isLoading || categoriesQuery.isError}
              >
                <option value="ALL">전체 Category</option>
                <option value="UNCATEGORIZED">미분류</option>
                {(categoriesQuery.data ?? []).map((category) => (
                  <option key={category.categoryId} value={`CATEGORY:${category.categoryId}`}>{category.name}</option>
                ))}
              </select>
            </label>
            {categoriesQuery.isError && <p className="quest-management-page__filter-error" role="alert">Category 목록을 불러오지 못했습니다. <button type="button" onClick={() => void categoriesQuery.refetch()}>다시 시도</button></p>}
            {filteredQuests.length === 0 ? <EmptyState compact message="해당 상태의 Quest가 없습니다." /> : (
              <div className="quest-management-page__groups">
                {groupedQuests.map(([key, group]) => {
                  const categoryId = key === 'UNCATEGORIZED' ? null : Number(key.slice('CATEGORY:'.length));
                  const categoryName = categoryId === null ? '미분류' : categoryNames.get(categoryId) ?? `Category #${categoryId}`;
                  return (
                    <section className="quest-management-page__group" key={key} aria-labelledby={`quest-category-${key}`}>
                      <header className="quest-management-page__group-header">
                        <h3 id={`quest-category-${key}`}>{categoryName}</h3>
                        <span>{group.length}개</span>
                      </header>
                      <div className="quest-management-page__items">
                        {group.map((quest) => (
                          <button key={quest.questId} type="button" className={`quest-management-page__item${selectedQuestId === quest.questId ? ' is-selected' : ''}`} onClick={() => { setShowSuccess(false); setSelectedQuestId(quest.questId); }}>
                            <span className="quest-management-page__item-title">{quest.title}</span>
                            <span className="quest-management-page__item-meta">{questSummary(quest)}</span>
                            <span className="quest-management-page__item-meta">ResetPolicy · {quest.resetPolicyId === null ? '사용하지 않음' : resetPolicyNames.get(quest.resetPolicyId) ?? `#${quest.resetPolicyId}`}</span>
                            <span className={`quest-management-page__status${quest.active ? ' is-active' : ''}`}>{quest.active ? '활성' : '비활성'}</span>
                          </button>
                        ))}
                      </div>
                    </section>
                  );
                })}
              </div>
            )}
          </aside>

          <div className="quest-management-page__detail-panel">
            {selectedQuestQuery.isLoading ? <LoadingState message="Quest 상세 정보를 불러오는 중입니다." /> : selectedQuestQuery.isError ? (
              <ErrorState message={errorMessage(selectedQuestQuery.error, 'Quest 상세 정보를 불러오지 못했습니다.')} onRetry={() => void selectedQuestQuery.refetch()} retrying={selectedQuestQuery.isFetching} />
            ) : selectedQuest === undefined ? <EmptyState message="확인할 Quest를 선택해 주세요." /> : isEditing ? (
              <>
                <button className="quest-management-page__back" type="button" onClick={handleBack} disabled={mutation.update.isPending}><ArrowLeft aria-hidden="true" size={16} /> 상세 정보로 돌아가기</button>
                <QuestEditForm quest={selectedQuest} onCancel={handleBack} onSubmit={handleEditSubmit} isSubmitting={mutation.update.isPending} submitError={mutation.update.error?.message ?? null} submitFieldErrors={toQuestFormErrors(mutation.update.error)} onDirtyChange={setIsDirty} />
              </>
            ) : (
              <article className="quest-management-page__detail">
                <header className="quest-management-page__detail-header">
                  <div><span className="page-placeholder__eyebrow">QUEST DETAIL</span><h3>{selectedQuest.title}</h3><p>{selectedQuest.description || '설명이 없습니다.'}</p></div>
                  <span className={`quest-management-page__status${selectedQuest.active ? ' is-active' : ''}`}>{selectedQuest.active ? '활성' : '비활성'}</span>
                </header>
                <dl className="quest-management-page__facts">
                  <div><dt>Quest 유형</dt><dd>{questTypeLabels[selectedQuest.questType]}</dd></div>
                  <div><dt>반복 주기</dt><dd>{recurrenceLabels[selectedQuest.recurrenceType]}{selectedQuest.customDays.length > 0 ? ` · ${selectedQuest.customDays.join(', ')}` : ''}</dd></div>
                  <div><dt>난이도</dt><dd>{selectedQuest.difficulty}</dd></div>
                  <div><dt>목표</dt><dd>{selectedQuest.questType === 'CHECK' ? `${selectedQuest.targetCount ?? '-'}회` : `${selectedQuest.targetTimeMinutes ?? '-'}분`}</dd></div>
                  <div><dt>Category</dt><dd>{selectedQuest.category?.name ?? '연결되지 않음'}</dd></div>
                  <div><dt>ResetPolicy</dt><dd>{selectedQuest.resetPolicy?.name ?? '사용하지 않음'}</dd></div>
                </dl>
                <p className="quest-management-page__history-note">이 화면의 Quest 정의를 수정해도 과거 QuestExecution 수행 기록은 변경되지 않습니다.</p>
                {mutation.update.isError && <p className="quest-management-page__mutation-error" role="alert">{errorMessage(mutation.update.error, 'Quest 변경에 실패했습니다.')}</p>}
                <footer className="quest-management-page__actions">
                  <button type="button" onClick={() => { setShowSuccess(false); setIsEditing(true); }} disabled={mutation.update.isPending}><Edit3 aria-hidden="true" size={15} /> 수정</button>
                  <button type="button" className="is-secondary" onClick={() => void handleToggleActive()} disabled={mutation.update.isPending}><Power aria-hidden="true" size={15} /> {mutation.update.isPending ? '변경 중…' : selectedQuest.active ? '비활성화' : '활성화'}</button>
                </footer>
              </article>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
