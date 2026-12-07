import { useEffect, useState, type FormEvent } from 'react';
import { ApiHttpError } from '../../../api/client';
import type { ResetType, WeekStartDay } from '../../../api/types';
import { useResetPolicyMutation } from '../../../hooks/useResetPolicyMutation';
import type { ResetPolicyRequest } from '../../../services/resetPolicyService';

import './ResetPolicyCreateForm.css';

interface ResetPolicyCreateFormProps {
  onCancel: () => void;
  onSuccess: () => void;
  onDirtyChange?: (dirty: boolean) => void;
}

type FormErrors = Partial<Record<'name' | 'resetType' | 'resetTime' | 'timezone' | 'weekStartDay' | 'interval' | 'intervalUnit', string>>;

const resetTypes: { value: ResetType; label: string }[] = [
  { value: 'DAILY', label: 'DAILY · 매일' },
  { value: 'WEEKLY', label: 'WEEKLY · 매주' },
  { value: 'CUSTOM', label: 'CUSTOM · 사용자 지정' },
];

const weekStartDays: { value: WeekStartDay; label: string }[] = [
  { value: 'MONDAY', label: '월요일' },
  { value: 'TUESDAY', label: '화요일' },
  { value: 'WEDNESDAY', label: '수요일' },
  { value: 'THURSDAY', label: '목요일' },
  { value: 'FRIDAY', label: '금요일' },
  { value: 'SATURDAY', label: '토요일' },
  { value: 'SUNDAY', label: '일요일' },
];

const timezones = [
  'Asia/Seoul',
  'UTC',
  'Asia/Tokyo',
  'Asia/Shanghai',
  'Asia/Singapore',
  'America/Los_Angeles',
  'America/New_York',
  'Europe/London',
  'Europe/Paris',
];

function validateTime(value: string): boolean {
  return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function validateForm(values: {
  name: string;
  resetType: ResetType;
  resetTime: string;
  timezone: string;
  weekStartDay: WeekStartDay | '';
  interval: string;
  intervalUnit: 'DAY' | 'WEEK';
}): FormErrors {
  const errors: FormErrors = {};
  if (!values.name.trim()) errors.name = '정책 이름은 필수입니다.';
  if (values.name.trim().length > 50) errors.name = '정책 이름은 50자 이하로 입력해 주세요.';
  if (!validateTime(values.resetTime)) errors.resetTime = '초기화 시각은 HH:mm 형식으로 입력해 주세요.';
  if (!values.timezone.trim()) errors.timezone = '시간대는 필수입니다.';
  if (values.resetType === 'WEEKLY' && values.weekStartDay === '') errors.weekStartDay = 'WEEKLY에는 주 시작 요일이 필요합니다.';
  if (values.resetType === 'CUSTOM') {
    const interval = Number(values.interval);
    if (!Number.isInteger(interval) || interval < 1) errors.interval = '간격은 1 이상의 정수여야 합니다.';
    if (values.intervalUnit === 'WEEK' && values.weekStartDay === '') errors.weekStartDay = 'CUSTOM + WEEK에는 주 시작 요일이 필요합니다.';
  }
  return errors;
}

export function ResetPolicyCreateForm({ onCancel, onSuccess, onDirtyChange }: ResetPolicyCreateFormProps) {
  const { create } = useResetPolicyMutation();
  const [name, setName] = useState('');
  const [resetType, setResetType] = useState<ResetType>('DAILY');
  const [resetTime, setResetTime] = useState('00:00');
  const [timezone, setTimezone] = useState('Asia/Seoul');
  const [weekStartDay, setWeekStartDay] = useState<WeekStartDay | ''>('MONDAY');
  const [interval, setInterval] = useState('1');
  const [intervalUnit, setIntervalUnit] = useState<'DAY' | 'WEEK'>('DAY');
  const [active, setActive] = useState(true);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const isDirty = name !== '' || resetType !== 'DAILY' || resetTime !== '00:00' || timezone !== 'Asia/Seoul'
    || weekStartDay !== 'MONDAY' || interval !== '1' || intervalUnit !== 'DAY' || !active;

  useEffect(() => {
    onDirtyChange?.(isDirty);
    return () => onDirtyChange?.(false);
  }, [isDirty, onDirtyChange]);

  const changeResetType = (nextType: ResetType) => {
    setResetType(nextType);
    if (nextType === 'DAILY') setWeekStartDay('');
    if (nextType === 'WEEKLY') setWeekStartDay('MONDAY');
    if (nextType === 'CUSTOM' && weekStartDay === '') setWeekStartDay('MONDAY');
    setErrors({});
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validateForm({ name, resetType, resetTime, timezone, weekStartDay, interval, intervalUnit });
    setErrors(nextErrors);
    setSubmitError(null);
    if (Object.keys(nextErrors).length > 0) return;

    const request: ResetPolicyRequest = {
      name: name.trim(),
      resetType,
      resetTime,
      timezone: timezone.trim(),
      active,
    };
    if (resetType === 'WEEKLY' || (resetType === 'CUSTOM' && intervalUnit === 'WEEK')) request.weekStartDay = weekStartDay as WeekStartDay;
    if (resetType === 'CUSTOM') {
      request.interval = Number(interval);
      request.intervalUnit = intervalUnit;
    }

    try {
      await create.mutateAsync(request);
      onSuccess();
    } catch (error) {
      if (error instanceof ApiHttpError && error.details !== null) {
        const serverErrors: FormErrors = {};
        for (const detail of error.details) {
          if (detail.field in serverErrors || ['name', 'resetType', 'resetTime', 'timezone', 'weekStartDay', 'interval', 'intervalUnit'].includes(detail.field)) {
            serverErrors[detail.field as keyof FormErrors] = detail.message;
          }
        }
        setErrors(serverErrors);
      }
      setSubmitError(error instanceof Error ? error.message : 'ResetPolicy를 생성하지 못했습니다.');
    }
  };

  const showWeekStartDay = resetType === 'WEEKLY' || (resetType === 'CUSTOM' && intervalUnit === 'WEEK');

  return (
    <section className="reset-policy-create" aria-labelledby="reset-policy-create-title">
      <div className="reset-policy-create__heading">
        <div>
          <span className="page-placeholder__eyebrow">NEW RESET POLICY</span>
          <h2 id="reset-policy-create-title">ResetPolicy 생성</h2>
          <p>QuestExecution의 주기 경계를 정의하는 정책을 등록합니다.</p>
        </div>
      </div>
      <form className="reset-policy-create__form" onSubmit={(event) => void submit(event)} noValidate>
        <label>
          정책 이름
          <input maxLength={50} value={name} onChange={(event) => setName(event.target.value)} aria-invalid={errors.name !== undefined} />
          {errors.name && <span className="reset-policy-create__field-error">{errors.name}</span>}
        </label>
        <label>
          초기화 유형
          <select value={resetType} onChange={(event) => changeResetType(event.target.value as ResetType)}>
            {resetTypes.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
          </select>
          {errors.resetType && <span className="reset-policy-create__field-error">{errors.resetType}</span>}
        </label>
        <label>
          초기화 시각
          <input type="time" value={resetTime} onChange={(event) => setResetTime(event.target.value)} aria-invalid={errors.resetTime !== undefined} />
          {errors.resetTime && <span className="reset-policy-create__field-error">{errors.resetTime}</span>}
        </label>
        <label>
          시간대
          <input list="reset-policy-timezones" value={timezone} onChange={(event) => setTimezone(event.target.value)} placeholder="예: Asia/Seoul" aria-invalid={errors.timezone !== undefined} />
          <datalist id="reset-policy-timezones">{timezones.map((zone) => <option key={zone} value={zone} />)}</datalist>
          {errors.timezone && <span className="reset-policy-create__field-error">{errors.timezone}</span>}
        </label>
        {resetType === 'CUSTOM' && (
          <label>
            간격 단위
            <select value={intervalUnit} onChange={(event) => setIntervalUnit(event.target.value as 'DAY' | 'WEEK')}>
              <option value="DAY">일</option>
              <option value="WEEK">주</option>
            </select>
            {errors.intervalUnit && <span className="reset-policy-create__field-error">{errors.intervalUnit}</span>}
          </label>
        )}
        {resetType === 'CUSTOM' && (
          <label>
            반복 간격
            <input type="number" min={1} step={1} value={interval} onChange={(event) => setInterval(event.target.value)} aria-invalid={errors.interval !== undefined} />
            {errors.interval && <span className="reset-policy-create__field-error">{errors.interval}</span>}
          </label>
        )}
        {showWeekStartDay && (
          <label>
            주 시작 요일
            <select value={weekStartDay} onChange={(event) => setWeekStartDay(event.target.value as WeekStartDay)} aria-invalid={errors.weekStartDay !== undefined}>
              <option value="" disabled>선택해 주세요</option>
              {weekStartDays.map((day) => <option key={day.value} value={day.value}>{day.label}</option>)}
            </select>
            {errors.weekStartDay && <span className="reset-policy-create__field-error">{errors.weekStartDay}</span>}
          </label>
        )}
        {resetType === 'CUSTOM' && <p className="reset-policy-create__hint">CUSTOM 정책은 Quest 생성 시점을 기준으로 첫 초기화 시점을 계산합니다.</p>}
        <label className="reset-policy-create__checkbox">
          <input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} />
          활성 정책으로 등록
        </label>
        {submitError && <p className="reset-policy-create__error" role="alert">{submitError}</p>}
        <footer className="reset-policy-create__actions">
          <button type="button" className="reset-policy-create__cancel" onClick={onCancel} disabled={create.isPending}>취소</button>
          <button type="submit" disabled={create.isPending}>{create.isPending ? '저장 중…' : '정책 생성'}</button>
        </footer>
      </form>
    </section>
  );
}
