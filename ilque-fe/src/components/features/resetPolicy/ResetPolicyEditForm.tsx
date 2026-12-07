import { useEffect, useState, type FormEvent } from 'react';
import { ApiHttpError } from '../../../api/client';
import type { ResetPolicyResponse, WeekStartDay } from '../../../api/types';
import { useQuestReferencesQuery } from '../../../hooks/useQuestReferencesQuery';
import { useResetPolicyMutation } from '../../../hooks/useResetPolicyMutation';

import './ResetPolicyEditForm.css';

interface ResetPolicyEditFormProps {
  policy: ResetPolicyResponse;
  onCancel: () => void;
  onSuccess: () => void;
  onDirtyChange?: (dirty: boolean) => void;
}

type FormErrors = Partial<Record<'name' | 'resetTime' | 'timezone' | 'weekStartDay' | 'interval', string>>;

const weekStartDays: { value: WeekStartDay; label: string }[] = [
  { value: 'MONDAY', label: '월요일' }, { value: 'TUESDAY', label: '화요일' },
  { value: 'WEDNESDAY', label: '수요일' }, { value: 'THURSDAY', label: '목요일' },
  { value: 'FRIDAY', label: '금요일' }, { value: 'SATURDAY', label: '토요일' },
  { value: 'SUNDAY', label: '일요일' },
];

const timezones = ['Asia/Seoul', 'UTC', 'Asia/Tokyo', 'Asia/Shanghai', 'Asia/Singapore', 'America/Los_Angeles', 'America/New_York', 'Europe/London', 'Europe/Paris'];

function validateTime(value: string): boolean {
  return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function formErrorFor(policy: ResetPolicyResponse, values: { name: string; resetTime: string; timezone: string; weekStartDay: WeekStartDay | ''; interval: string }): FormErrors {
  const errors: FormErrors = {};
  if (!values.name.trim()) errors.name = '정책 이름은 필수입니다.';
  if (values.name.trim().length > 50) errors.name = '정책 이름은 50자 이하로 입력해 주세요.';
  if (!validateTime(values.resetTime)) errors.resetTime = '초기화 시각은 HH:mm 형식으로 입력해 주세요.';
  if (!values.timezone.trim()) errors.timezone = '시간대는 필수입니다.';
  if (policy.resetType === 'WEEKLY' && values.weekStartDay === '') errors.weekStartDay = 'WEEKLY에는 주 시작 요일이 필요합니다.';
  if (policy.resetType === 'CUSTOM') {
    const interval = Number(values.interval);
    if (!Number.isInteger(interval) || interval < 1) errors.interval = '간격은 1 이상의 정수여야 합니다.';
    if (policy.intervalUnit === 'WEEK' && values.weekStartDay === '') errors.weekStartDay = 'CUSTOM + WEEK에는 주 시작 요일이 필요합니다.';
  }
  return errors;
}

function timeValue(value: string): string {
  return value.slice(0, 5);
}

export function ResetPolicyEditForm({ policy, onCancel, onSuccess, onDirtyChange }: ResetPolicyEditFormProps) {
  const { update } = useResetPolicyMutation();
  const referencesQuery = useQuestReferencesQuery();
  const [name, setName] = useState(policy.name);
  const [resetTime, setResetTime] = useState(timeValue(policy.resetTime));
  const [timezone, setTimezone] = useState(policy.timezone);
  const [weekStartDay, setWeekStartDay] = useState<WeekStartDay | ''>(policy.weekStartDay ?? '');
  const [interval, setInterval] = useState(policy.interval?.toString() ?? '1');
  const [active, setActive] = useState(policy.active);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const isDirty = name !== policy.name
    || timeValue(policy.resetTime) !== resetTime
    || timezone !== policy.timezone
    || (policy.weekStartDay ?? '') !== weekStartDay
    || (policy.interval?.toString() ?? '1') !== interval
    || active !== policy.active;

  useEffect(() => {
    onDirtyChange?.(isDirty);
    return () => onDirtyChange?.(false);
  }, [isDirty, onDirtyChange]);

  const references = (referencesQuery.data ?? []).filter((quest) => quest.resetPolicyId === policy.resetPolicyId);
  const hasReferences = references.length > 0;
  const hasActiveReferences = references.some((quest) => quest.active);
  const rulesDisabled = hasReferences || referencesQuery.isLoading || referencesQuery.isError;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = formErrorFor(policy, { name, resetTime, timezone, weekStartDay, interval });
    setErrors(nextErrors);
    setSubmitError(null);
    if (Object.keys(nextErrors).length > 0) return;

    const request: Record<string, string | number | boolean> = { name: name.trim(), active };
    if (!rulesDisabled) {
      request.resetTime = resetTime;
      request.timezone = timezone.trim();
      if (policy.resetType === 'WEEKLY' || (policy.resetType === 'CUSTOM' && policy.intervalUnit === 'WEEK')) request.weekStartDay = weekStartDay;
      if (policy.resetType === 'CUSTOM') request.interval = Number(interval);
    }

    try {
      await update.mutateAsync({ resetPolicyId: policy.resetPolicyId, request });
      onSuccess();
    } catch (error) {
      if (error instanceof ApiHttpError && error.details !== null) {
        const serverErrors: FormErrors = {};
        for (const detail of error.details) {
          if (['name', 'resetTime', 'timezone', 'weekStartDay', 'interval'].includes(detail.field)) {
            serverErrors[detail.field as keyof FormErrors] = detail.message;
          }
        }
        setErrors(serverErrors);
      }
      setSubmitError(error instanceof Error ? error.message : 'ResetPolicy를 수정하지 못했습니다.');
    }
  };

  return (
    <section className="reset-policy-edit" aria-labelledby="reset-policy-edit-title">
      <div className="reset-policy-edit__heading">
        <div>
          <span className="page-placeholder__eyebrow">EDIT RESET POLICY</span>
          <h2 id="reset-policy-edit-title">ResetPolicy 수정</h2>
          <p>{policy.name}의 설정을 수정합니다.</p>
        </div>
      </div>
      {referencesQuery.isError && <p className="reset-policy-edit__notice reset-policy-edit__notice--error" role="alert">Quest 참조 정보를 확인하지 못해 초기화 규칙을 안전하게 수정할 수 없습니다. 이름과 상태만 수정할 수 있습니다.</p>}
      {hasReferences && !referencesQuery.isError && <p className="reset-policy-edit__notice" role="status">Quest에서 사용 중인 정책이므로 초기화 규칙은 수정할 수 없습니다. 정책 이름은 수정할 수 있습니다.</p>}
      <form className="reset-policy-edit__form" onSubmit={(event) => void submit(event)} noValidate>
        <label>
          정책 이름
          <input maxLength={50} value={name} onChange={(event) => setName(event.target.value)} aria-invalid={errors.name !== undefined} />
          {errors.name && <span className="reset-policy-edit__field-error">{errors.name}</span>}
        </label>
        <label>
          초기화 유형
          <input value={policy.resetType} disabled />
        </label>
        <label>
          초기화 시각
          <input type="time" value={resetTime} disabled={rulesDisabled} onChange={(event) => setResetTime(event.target.value)} aria-invalid={errors.resetTime !== undefined} />
          {errors.resetTime && <span className="reset-policy-edit__field-error">{errors.resetTime}</span>}
        </label>
        <label>
          시간대
          <input list="reset-policy-edit-timezones" value={timezone} disabled={rulesDisabled} onChange={(event) => setTimezone(event.target.value)} aria-invalid={errors.timezone !== undefined} />
          <datalist id="reset-policy-edit-timezones">{timezones.map((zone) => <option key={zone} value={zone} />)}</datalist>
          {errors.timezone && <span className="reset-policy-edit__field-error">{errors.timezone}</span>}
        </label>
        {policy.resetType === 'CUSTOM' && (
          <label>
            간격 단위
            <input value={policy.intervalUnit ?? ''} disabled />
          </label>
        )}
        {policy.resetType === 'CUSTOM' && (
          <label>
            반복 간격
            <input type="number" min={1} step={1} value={interval} disabled={rulesDisabled} onChange={(event) => setInterval(event.target.value)} aria-invalid={errors.interval !== undefined} />
            {errors.interval && <span className="reset-policy-edit__field-error">{errors.interval}</span>}
          </label>
        )}
        {(policy.resetType === 'WEEKLY' || (policy.resetType === 'CUSTOM' && policy.intervalUnit === 'WEEK')) && (
          <label>
            주 시작 요일
            <select value={weekStartDay} disabled={rulesDisabled} onChange={(event) => setWeekStartDay(event.target.value as WeekStartDay)} aria-invalid={errors.weekStartDay !== undefined}>
              <option value="" disabled>선택해 주세요</option>
              {weekStartDays.map((day) => <option key={day.value} value={day.value}>{day.label}</option>)}
            </select>
            {errors.weekStartDay && <span className="reset-policy-edit__field-error">{errors.weekStartDay}</span>}
          </label>
        )}
        <label className="reset-policy-edit__checkbox">
          <input type="checkbox" checked={active} disabled={hasActiveReferences || referencesQuery.isLoading || referencesQuery.isError} onChange={(event) => setActive(event.target.checked)} />
          활성 정책
        </label>
        {submitError && <p className="reset-policy-edit__error" role="alert">{submitError}</p>}
        <footer className="reset-policy-edit__actions">
          <button type="button" className="reset-policy-edit__cancel" onClick={onCancel} disabled={update.isPending}>취소</button>
          <button type="submit" disabled={update.isPending || referencesQuery.isLoading}>{update.isPending ? '저장 중…' : '변경 저장'}</button>
        </footer>
      </form>
    </section>
  );
}
