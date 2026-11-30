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

function toQueryParams(from: string, to: string, page: number, size: HistoryQueryParams['size']): HistoryQueryParams {
  return {
    from: toSeoulStartInstant(from),
    to: toSeoulStartInstant(addDays(to, 1)),
    page,
    size,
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
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState<HistoryQueryParams['size']>(20);
  const [validationError, setValidationError] = useState<string | null>(null);
  const historyQuery = useHistoryQuery(toQueryParams(appliedDates.from, appliedDates.to, page, pageSize));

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
    setPage(0);
  };

  const resetFilter = () => {
    setStartDate(defaultDates.from);
    setEndDate(defaultDates.to);
    setAppliedDates(defaultDates);
    setPage(0);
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
      {historyQuery.data && historyQuery.data.totalPages > 0 && (
        <nav className="history-pagination" aria-label="Quest 수행 이력 페이지">
          <label className="history-pagination__size">
            페이지당 표시
            <select value={pageSize} onChange={(event) => {
              setPageSize(Number(event.target.value) as HistoryQueryParams['size']);
              setPage(0);
            }}>
              {[10, 20, 30, 50].map((size) => <option key={size} value={size}>{size}개</option>)}
            </select>
          </label>
          <div className="history-pagination__pages">
            <button type="button" disabled={historyQuery.data.first || historyQuery.isFetching} onClick={() => setPage((current) => Math.max(0, current - 1))} aria-label="이전 페이지">이전</button>
            {Array.from({ length: historyQuery.data.totalPages }, (_, index) => index).map((pageNumber) => (
              <button key={pageNumber} type="button" className={pageNumber === page ? 'history-pagination__page--active' : ''}
                aria-current={pageNumber === page ? 'page' : undefined} disabled={historyQuery.isFetching}
                onClick={() => setPage(pageNumber)}>{pageNumber + 1}</button>
            ))}
            <button type="button" disabled={historyQuery.data.last || historyQuery.isFetching} onClick={() => setPage((current) => current + 1)} aria-label="다음 페이지">다음</button>
          </div>
        </nav>
      )}
    </main>
  );
}
