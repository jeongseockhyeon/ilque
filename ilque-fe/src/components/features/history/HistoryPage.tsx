import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { useHistoryQuery } from '../../../hooks/useHistoryQuery';
import type { HistoryQueryParams } from '../../../services/historyService';
import { HistoryList } from './HistoryList';

import './HistoryPage.css';

function getSeoulDateParts(date: Date): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, Number(value)]));
  return { year: values.year, month: values.month, day: values.day };
}

function seoulDateAtMidnight(date: Date): Date {
  const { year, month, day } = getSeoulDateParts(date);
  return new Date(Date.UTC(year, month - 1, day) - 9 * 60 * 60 * 1000);
}

function getDefaultHistoryDateKeys(): { from: string; to: string } {
  const today = seoulDateAtMidnight(new Date());
  const from = new Date(today);
  from.setUTCDate(from.getUTCDate() - 30);
  const to = new Date(today);
  to.setUTCDate(to.getUTCDate() + 1);
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
}

function addDays(dateKey: string, amount: number): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + amount)).toISOString().slice(0, 10);
}

function toSeoulStartInstant(dateKey: string): string {
  return new Date(`${dateKey}T00:00:00+09:00`).toISOString();
}

function toQueryParams(from: string, to: string): HistoryQueryParams {
  return {
    from: toSeoulStartInstant(from),
    to: toSeoulStartInstant(addDays(to, 1)),
    page: 0,
    size: 20,
  };
}

function isValidDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day;
}

export function HistoryPage() {
  const defaultDates = useMemo(() => getDefaultHistoryDateKeys(), []);
  const [startDate, setStartDate] = useState(defaultDates.from);
  const [endDate, setEndDate] = useState(defaultDates.to);
  const [appliedDates, setAppliedDates] = useState(defaultDates);
  const [validationError, setValidationError] = useState<string | null>(null);
  const historyQuery = useHistoryQuery(toQueryParams(appliedDates.from, appliedDates.to));

  const validateDates = (): boolean => {
    if (startDate === '' || endDate === '') {
      setValidationError('시작일과 종료일을 모두 선택해 주세요.');
      return false;
    }
    if (!isValidDateKey(startDate) || !isValidDateKey(endDate)) {
      setValidationError('날짜는 YYYY-MM-DD 형식의 유효한 날짜로 입력해 주세요.');
      return false;
    }
    if (startDate > endDate) {
      setValidationError('시작일은 종료일보다 늦을 수 없습니다.');
      return false;
    }
    setValidationError(null);
    return true;
  };

  const submitFilter = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validateDates()) return;
    setAppliedDates({ from: startDate, to: endDate });
  };

  const resetFilter = () => {
    setStartDate(defaultDates.from);
    setEndDate(defaultDates.to);
    setAppliedDates(defaultDates);
    setValidationError(null);
  };

  return (
    <main className="history-page" aria-labelledby="history-page-title">
      <h1 id="history-page-title" className="data-state__sr-only">Quest 수행 이력</h1>
      <form className="history-filter" onSubmit={submitFilter}>
        <div className="history-filter__heading">
          <div>
            <span className="page-placeholder__eyebrow">FILTER PERIOD</span>
            <h2>조회 기간</h2>
            <p>수행 주기의 시작 날짜를 기준으로 Quest 이력을 조회합니다.</p>
          </div>
          <button className="history-filter__reset" type="button" onClick={resetFilter}>초기화</button>
        </div>
        <div className="history-filter__fields">
          <label>
            시작일
            <input type="text" inputMode="numeric" maxLength={10} placeholder="YYYY-MM-DD" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
          </label>
          <span className="history-filter__separator" aria-hidden="true">~</span>
          <label>
            종료일
            <input type="text" inputMode="numeric" maxLength={10} placeholder="YYYY-MM-DD" value={endDate} onChange={(event) => setEndDate(event.target.value)} />
          </label>
          <button className="history-filter__submit" type="submit">조회</button>
        </div>
        {validationError !== null && <p className="history-filter__error" role="alert">{validationError}</p>}
      </form>
      <HistoryList
        data={historyQuery.data}
        isLoading={historyQuery.isLoading}
        isError={historyQuery.isError}
        error={historyQuery.error}
        isFetching={historyQuery.isFetching}
        onRetry={() => void historyQuery.refetch()}
      />
    </main>
  );
}
