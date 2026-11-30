import { useMemo } from 'react';
import { useHistoryQuery } from '../../../hooks/useHistoryQuery';
import { HistoryList } from './HistoryList';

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

function getDefaultHistoryRange(): { from: string; to: string } {
  const today = seoulDateAtMidnight(new Date());
  const from = new Date(today);
  from.setUTCDate(from.getUTCDate() - 30);
  const to = new Date(today);
  to.setUTCDate(to.getUTCDate() + 1);
  return { from: from.toISOString(), to: to.toISOString() };
}

export function HistoryPage() {
  const range = useMemo(() => getDefaultHistoryRange(), []);
  const historyQuery = useHistoryQuery({ from: range.from, to: range.to, page: 0, size: 20 });

  return (
    <main aria-labelledby="history-page-title">
      <h1 id="history-page-title" className="data-state__sr-only">Quest 수행 이력</h1>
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
