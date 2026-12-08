import { useState, type FormEvent } from 'react';
import type { Difficulty, QuestType } from '../../../api/types';
import { useQuestCreationData } from '../../../hooks/useQuestCreationData';

import './QuestCreateForm.css';

export interface QuestBasicFormValues {
  title: string;
  description: string | null;
  questType: QuestType;
  difficulty: Difficulty;
  categoryId: number;
  resetPolicyId: number;
}

interface QuestCreateFormProps {
  onCancel?: () => void;
  onSubmit: (values: QuestBasicFormValues) => void;
}

const questTypes: { value: QuestType; label: string; description: string }[] = [
  { value: 'CHECK', label: '체크형', description: '횟수 목표를 달성하면 완료합니다.' },
  { value: 'TIME_BASED', label: '시간형', description: '목표 시간(분)을 달성하면 완료합니다.' },
];

const difficulties: { value: Difficulty; label: string; description: string }[] = [
  { value: 'EASY', label: 'EASY', description: '가벼운 난이도' },
  { value: 'NORMAL', label: 'NORMAL', description: '일반 난이도' },
  { value: 'HARD', label: 'HARD', description: '높은 난이도' },
  { value: 'EPIC', label: 'EPIC', description: '최고 난이도' },
];

function validateBasicForm(title: string, description: string): string | null {
  if (!title) return 'Quest 제목은 필수입니다.';
  if (title.length > 100) return 'Quest 제목은 100자 이하로 입력해 주세요.';
  if (title !== title.trim()) return 'Quest 제목 앞뒤에는 공백을 입력할 수 없습니다.';
  if (description.length > 1000) return '설명은 1,000자 이하로 입력해 주세요.';
  if (description !== description.trim()) return '설명 앞뒤에는 공백을 입력할 수 없습니다.';
  return null;
}

export function QuestCreateForm({ onCancel, onSubmit }: QuestCreateFormProps) {
  const { categoriesQuery, resetPoliciesQuery, activeCategories, activeResetPolicies } = useQuestCreationData();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [questType, setQuestType] = useState<QuestType>('CHECK');
  const [difficulty, setDifficulty] = useState<Difficulty>('NORMAL');
  const [categoryId, setCategoryId] = useState('');
  const [resetPolicyId, setResetPolicyId] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const error = validateBasicForm(title, description);
    if (error !== null) {
      setFormError(error);
      return;
    }
    if (categoryId === '') {
      setFormError('Category를 선택해 주세요.');
      return;
    }
    if (resetPolicyId === '') {
      setFormError('반복 Quest에 사용할 ResetPolicy를 선택해 주세요.');
      return;
    }
    setFormError(null);

    onSubmit({
      title,
      description: description || null,
      questType,
      difficulty,
      categoryId: Number(categoryId),
      resetPolicyId: Number(resetPolicyId),
    });
  };

  return (
    <form className="quest-create-form" onSubmit={submit} noValidate>
      <div className="quest-create-form__field quest-create-form__field--full">
        <label htmlFor="quest-title">Quest 제목</label>
        <input
          id="quest-title"
          maxLength={100}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          aria-invalid={formError !== null && title === ''}
          placeholder="예: 일일 의뢰 완료하기"
        />
      </div>

      <div className="quest-create-form__field quest-create-form__field--full">
        <label htmlFor="quest-description">설명 <span>(선택)</span></label>
        <textarea
          id="quest-description"
          maxLength={1000}
          rows={4}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Quest 수행 방법이나 메모를 입력해 주세요."
        />
        <span className="quest-create-form__counter">{description.length} / 1,000</span>
      </div>

      <div className="quest-create-form__field">
        <label htmlFor="quest-category">Category</label>
        <select
          id="quest-category"
          value={categoryId}
          disabled={categoriesQuery.isLoading || categoriesQuery.isError || activeCategories.length === 0}
          onChange={(event) => setCategoryId(event.target.value)}
          aria-busy={categoriesQuery.isLoading}
        >
          <option value="">{categoriesQuery.isLoading ? '불러오는 중…' : 'Category를 선택해 주세요'}</option>
          {activeCategories.map((category) => <option key={category.categoryId} value={category.categoryId}>{category.name}</option>)}
        </select>
        {categoriesQuery.isError && <span className="quest-create-form__field-error">Category를 불러오지 못했습니다. <button type="button" onClick={() => void categoriesQuery.refetch()}>다시 시도</button></span>}
        {!categoriesQuery.isLoading && !categoriesQuery.isError && activeCategories.length === 0 && <span className="quest-create-form__field-hint">활성 Category가 없어 Quest를 생성할 수 없습니다.</span>}
      </div>

      <div className="quest-create-form__field">
        <label htmlFor="quest-reset-policy">ResetPolicy</label>
        <select
          id="quest-reset-policy"
          value={resetPolicyId}
          disabled={resetPoliciesQuery.isLoading || resetPoliciesQuery.isError || activeResetPolicies.length === 0}
          onChange={(event) => setResetPolicyId(event.target.value)}
          aria-busy={resetPoliciesQuery.isLoading}
        >
          <option value="">{resetPoliciesQuery.isLoading ? '불러오는 중…' : 'ResetPolicy를 선택해 주세요'}</option>
          {activeResetPolicies.map((policy) => <option key={policy.resetPolicyId} value={policy.resetPolicyId}>{policy.name} · {policy.resetType} · {policy.resetTime.slice(0, 5)} · {policy.timezone}</option>)}
        </select>
        {resetPoliciesQuery.isError && <span className="quest-create-form__field-error">ResetPolicy를 불러오지 못했습니다. <button type="button" onClick={() => void resetPoliciesQuery.refetch()}>다시 시도</button></span>}
        {!resetPoliciesQuery.isLoading && !resetPoliciesQuery.isError && activeResetPolicies.length === 0 && <span className="quest-create-form__field-hint">활성 ResetPolicy가 없어 반복 Quest를 생성할 수 없습니다.</span>}
      </div>

      <fieldset className="quest-create-form__fieldset">
        <legend>Quest 유형</legend>
        <div className="quest-create-form__options quest-create-form__options--two">
          {questTypes.map((type) => (
            <label className={`quest-create-form__option${questType === type.value ? ' quest-create-form__option--selected' : ''}`} key={type.value}>
              <input type="radio" name="quest-type" value={type.value} checked={questType === type.value} onChange={() => setQuestType(type.value)} />
              <span><strong>{type.label}</strong><small>{type.description}</small></span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="quest-create-form__fieldset">
        <legend>난이도</legend>
        <div className="quest-create-form__options quest-create-form__options--four">
          {difficulties.map((level) => (
            <label className={`quest-create-form__option${difficulty === level.value ? ' quest-create-form__option--selected' : ''}`} key={level.value}>
              <input type="radio" name="quest-difficulty" value={level.value} checked={difficulty === level.value} onChange={() => setDifficulty(level.value)} />
              <span><strong>{level.label}</strong><small>{level.description}</small></span>
            </label>
          ))}
        </div>
      </fieldset>

      {formError !== null && <p className="quest-create-form__error" role="alert">{formError}</p>}
      <footer className="quest-create-form__actions">
        {onCancel && <button type="button" className="quest-create-form__cancel" onClick={onCancel}>취소</button>}
        <button type="submit">다음 단계</button>
      </footer>
    </form>
  );
}
