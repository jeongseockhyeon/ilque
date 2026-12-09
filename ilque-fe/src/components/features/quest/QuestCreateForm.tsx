import { useState, type FormEvent } from 'react';
import type { Difficulty, QuestType, RecurrenceType, WeekStartDay } from '../../../api/types';
import { useQuestCreationData } from '../../../hooks/useQuestCreationData';

import './QuestCreateForm.css';

export interface QuestBasicFormValues {
  title: string;
  description: string | null;
  questType: QuestType;
  difficulty: Difficulty;
  recurrenceType: RecurrenceType;
  categoryId: number;
  resetPolicyId: number | null;
  customDays: WeekStartDay[];
  targetCount: number | null;
  targetTimeMinutes: number | null;
}

interface QuestCreateFormProps {
  onCancel?: () => void;
  onSubmit: (values: QuestBasicFormValues) => void | Promise<void>;
  isSubmitting?: boolean;
  submitError?: string | null;
}

const questTypes: { value: QuestType; label: string; description: string }[] = [
  { value: 'CHECK', label: '체크형', description: '횟수 목표를 달성하면 완료합니다.' },
  { value: 'TIME_BASED', label: '시간형', description: '목표 시간(분)을 달성하면 완료합니다.' },
];
const difficulties: { value: Difficulty; label: string; description: string }[] = [
  { value: 'EASY', label: 'EASY', description: '가벼운 난이도' }, { value: 'NORMAL', label: 'NORMAL', description: '일반 난이도' },
  { value: 'HARD', label: 'HARD', description: '높은 난이도' }, { value: 'EPIC', label: 'EPIC', description: '최고 난이도' },
];
const recurrenceTypes: { value: RecurrenceType; label: string; description: string }[] = [
  { value: 'ONCE', label: '한 번', description: '한 번만 수행합니다.' }, { value: 'DAILY', label: '매일', description: '매일 수행합니다.' },
  { value: 'WEEKLY', label: '매주', description: '매주 수행합니다.' }, { value: 'CUSTOM', label: '요일 지정', description: '선택한 요일에 수행합니다.' },
];
const weekDays: { value: WeekStartDay; label: string }[] = [
  { value: 'MONDAY', label: '월' }, { value: 'TUESDAY', label: '화' }, { value: 'WEDNESDAY', label: '수' },
  { value: 'THURSDAY', label: '목' }, { value: 'FRIDAY', label: '금' }, { value: 'SATURDAY', label: '토' }, { value: 'SUNDAY', label: '일' },
];

function validateBasicForm(title: string, description: string): string | null {
  if (!title) return 'Quest 제목은 필수입니다.';
  if (title.length > 100) return 'Quest 제목은 100자 이하로 입력해 주세요.';
  if (title !== title.trim()) return 'Quest 제목 앞뒤에는 공백을 입력할 수 없습니다.';
  if (description.length > 1000) return '설명은 1,000자 이하로 입력해 주세요.';
  if (description !== description.trim()) return '설명 앞뒤에는 공백을 입력할 수 없습니다.';
  return null;
}

function toPositiveInteger(value: string): number | null {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : null;
}

export function QuestCreateForm({ onCancel, onSubmit, isSubmitting = false, submitError = null }: QuestCreateFormProps) {
  const { categoriesQuery, resetPoliciesQuery, activeCategories, activeResetPolicies } = useQuestCreationData();
  const [title, setTitle] = useState(''); const [description, setDescription] = useState('');
  const [questType, setQuestType] = useState<QuestType>('CHECK'); const [difficulty, setDifficulty] = useState<Difficulty>('NORMAL');
  const [recurrenceType, setRecurrenceType] = useState<RecurrenceType>('DAILY'); const [customDays, setCustomDays] = useState<WeekStartDay[]>([]);
  const [categoryId, setCategoryId] = useState(''); const [resetPolicyId, setResetPolicyId] = useState('');
  const [targetCount, setTargetCount] = useState('1'); const [targetTimeMinutes, setTargetTimeMinutes] = useState('30');
  const [formError, setFormError] = useState<string | null>(null);

  const changeRecurrenceType = (nextType: RecurrenceType) => {
    setRecurrenceType(nextType); setFormError(null);
    if (nextType === 'ONCE') setResetPolicyId('');
    if (nextType !== 'CUSTOM') setCustomDays([]);
  };
  const toggleCustomDay = (day: WeekStartDay) => {
    setCustomDays((current) => current.includes(day) ? current.filter((selectedDay) => selectedDay !== day) : [...current, day]);
    setFormError(null);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const basicError = validateBasicForm(title, description);
    if (basicError !== null) return setFormError(basicError);
    if (categoryId === '') return setFormError('Category를 선택해 주세요.');
    if (recurrenceType !== 'ONCE' && resetPolicyId === '') return setFormError('반복 Quest에 사용할 ResetPolicy를 선택해 주세요.');
    if (recurrenceType === 'CUSTOM' && customDays.length === 0) return setFormError('CUSTOM Quest는 요일을 하나 이상 선택해 주세요.');
    if (questType === 'CHECK' && toPositiveInteger(targetCount) === null) return setFormError('CHECK Quest의 목표 횟수는 1 이상의 정수여야 합니다.');
    if (questType === 'TIME_BASED' && toPositiveInteger(targetTimeMinutes) === null) return setFormError('TIME_BASED Quest의 목표 시간은 1분 이상이어야 합니다.');
    setFormError(null);
    onSubmit({ title, description: description || null, questType, difficulty, recurrenceType, categoryId: Number(categoryId), resetPolicyId: recurrenceType === 'ONCE' ? null : Number(resetPolicyId), customDays: recurrenceType === 'CUSTOM' ? customDays : [], targetCount: questType === 'CHECK' ? toPositiveInteger(targetCount) : null, targetTimeMinutes: questType === 'TIME_BASED' ? toPositiveInteger(targetTimeMinutes) : null });
  };

  return (
    <form className="quest-create-form" onSubmit={submit} noValidate>
      <div className="quest-create-form__field quest-create-form__field--full"><label htmlFor="quest-title">Quest 제목</label><input id="quest-title" maxLength={100} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="예: 일일 의뢰 완료하기" /></div>
      <div className="quest-create-form__field quest-create-form__field--full"><label htmlFor="quest-description">설명 <span>(선택)</span></label><textarea id="quest-description" maxLength={1000} rows={4} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Quest 수행 방법이나 메모를 입력해 주세요." /><span className="quest-create-form__counter">{description.length} / 1,000</span></div>
      <div className="quest-create-form__field"><label htmlFor="quest-category">Category</label><select id="quest-category" value={categoryId} disabled={categoriesQuery.isLoading || categoriesQuery.isError || activeCategories.length === 0} onChange={(event) => setCategoryId(event.target.value)}><option value="">{categoriesQuery.isLoading ? '불러오는 중…' : 'Category를 선택해 주세요'}</option>{activeCategories.map((category) => <option key={category.categoryId} value={category.categoryId}>{category.name}</option>)}</select>{categoriesQuery.isError && <span className="quest-create-form__field-error">Category를 불러오지 못했습니다. <button type="button" onClick={() => void categoriesQuery.refetch()}>다시 시도</button></span>}{!categoriesQuery.isLoading && !categoriesQuery.isError && activeCategories.length === 0 && <span className="quest-create-form__field-hint">활성 Category가 없어 Quest를 생성할 수 없습니다.</span>}</div>
      <div className="quest-create-form__field"><label htmlFor="quest-reset-policy">ResetPolicy {recurrenceType === 'ONCE' && <span>(사용하지 않음)</span>}</label>{recurrenceType === 'ONCE' ? <p className="quest-create-form__field-hint">ONCE Quest는 ResetPolicy를 사용하지 않습니다.</p> : <><select id="quest-reset-policy" value={resetPolicyId} disabled={resetPoliciesQuery.isLoading || resetPoliciesQuery.isError || activeResetPolicies.length === 0} onChange={(event) => setResetPolicyId(event.target.value)}><option value="">{resetPoliciesQuery.isLoading ? '불러오는 중…' : 'ResetPolicy를 선택해 주세요'}</option>{activeResetPolicies.map((policy) => <option key={policy.resetPolicyId} value={policy.resetPolicyId}>{policy.name} · {policy.resetType} · {policy.resetTime.slice(0, 5)} · {policy.timezone}</option>)}</select>{resetPoliciesQuery.isError && <span className="quest-create-form__field-error">ResetPolicy를 불러오지 못했습니다. <button type="button" onClick={() => void resetPoliciesQuery.refetch()}>다시 시도</button></span>}{!resetPoliciesQuery.isLoading && !resetPoliciesQuery.isError && activeResetPolicies.length === 0 && <span className="quest-create-form__field-hint">활성 ResetPolicy가 없어 반복 Quest를 생성할 수 없습니다.</span>}</>}</div>
      <fieldset className="quest-create-form__fieldset"><legend>Quest 유형</legend><div className="quest-create-form__options quest-create-form__options--two">{questTypes.map((type) => <label className={`quest-create-form__option${questType === type.value ? ' quest-create-form__option--selected' : ''}`} key={type.value}><input type="radio" name="quest-type" checked={questType === type.value} onChange={() => { setQuestType(type.value); setFormError(null); }} /><span><strong>{type.label}</strong><small>{type.description}</small></span></label>)}</div></fieldset>
      <div className="quest-create-form__field"><label htmlFor="quest-target">{questType === 'CHECK' ? '목표 횟수' : '목표 시간(분)'}</label><input id="quest-target" type="number" min={1} step={1} value={questType === 'CHECK' ? targetCount : targetTimeMinutes} onChange={(event) => questType === 'CHECK' ? setTargetCount(event.target.value) : setTargetTimeMinutes(event.target.value)} /><span className="quest-create-form__field-hint">{questType === 'CHECK' ? '한 주기 동안 달성할 횟수입니다.' : '한 주기 동안 수행할 목표 시간입니다.'}</span></div>
      <fieldset className="quest-create-form__fieldset"><legend>반복 주기</legend><div className="quest-create-form__options quest-create-form__options--four">{recurrenceTypes.map((type) => <label className={`quest-create-form__option${recurrenceType === type.value ? ' quest-create-form__option--selected' : ''}`} key={type.value}><input type="radio" name="quest-recurrence" checked={recurrenceType === type.value} onChange={() => changeRecurrenceType(type.value)} /><span><strong>{type.label}</strong><small>{type.description}</small></span></label>)}</div></fieldset>
      {recurrenceType === 'CUSTOM' && <fieldset className="quest-create-form__fieldset"><legend>수행 요일</legend><div className="quest-create-form__day-options">{weekDays.map((day) => <label className={`quest-create-form__day-option${customDays.includes(day.value) ? ' quest-create-form__day-option--selected' : ''}`} key={day.value}><input type="checkbox" checked={customDays.includes(day.value)} onChange={() => toggleCustomDay(day.value)} /><span>{day.label}</span></label>)}</div><span className="quest-create-form__field-hint">수행할 요일을 하나 이상 선택해 주세요.</span></fieldset>}
      <fieldset className="quest-create-form__fieldset"><legend>난이도</legend><div className="quest-create-form__options quest-create-form__options--four">{difficulties.map((level) => <label className={`quest-create-form__option${difficulty === level.value ? ' quest-create-form__option--selected' : ''}`} key={level.value}><input type="radio" name="quest-difficulty" checked={difficulty === level.value} onChange={() => setDifficulty(level.value)} /><span><strong>{level.label}</strong><small>{level.description}</small></span></label>)}</div></fieldset>
      {(formError ?? submitError) !== null && <p className="quest-create-form__error" role="alert">{formError ?? submitError}</p>}<footer className="quest-create-form__actions">{onCancel && <button type="button" className="quest-create-form__cancel" onClick={onCancel} disabled={isSubmitting}>취소</button>}<button type="submit" disabled={isSubmitting || categoriesQuery.isLoading || resetPoliciesQuery.isLoading || categoriesQuery.isError || resetPoliciesQuery.isError || activeCategories.length === 0 || (recurrenceType !== 'ONCE' && activeResetPolicies.length === 0)}>{isSubmitting ? '생성 중…' : 'Quest 생성'}</button></footer>
    </form>
  );
}
