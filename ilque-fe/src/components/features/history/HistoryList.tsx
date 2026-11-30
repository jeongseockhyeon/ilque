import { CheckCircle2, ClipboardCheck, Clock3, History as HistoryIcon, Moon, SkipForward, XCircle } from 'lucide-react';
import type { QuestExecutionHistoryResponse, QuestExecutionResponse, QuestExecutionStatus } from '../../../api/types';
import { EmptyState, ErrorState, LoadingState } from '../../common/DataState';

import './HistoryList.css';

const statusLabels: Record<QuestExecutionStatus, string> = {
  PENDING: '대기 중',
  IN_PROGRESS: '진행 중',
  COMPLETED: '완료',
  MISSED: '놓침',
  SKIPPED: '건너뜀',
  REST_DAY: '휴식일',
};

const statusIcons: Record<QuestExecutionStatus, typeof CheckCircle2> = {
  PENDING: Clock3,
  IN_PROGRESS: Clock3,
  COMPLETED: CheckCircle2,
  MISSED: XCircle,
  SKIPPED: SkipForward,
  REST_DAY: Moon,
};

const questTypeLabels = {
  CHECK: '횟수형',
  TIME_BASED: '시간형',
} as const;

const dateTimeFormatter = new Intl.DateTimeFormat('ko-KR', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

function formatDateTime(value: string | null): string | null {
  return value === null ? null : dateTimeFormatter.format(new Date(value));
}

function formatPeriod(execution: QuestExecutionResponse): string {
  const start = formatDateTime(execution.periodStart);
  const end = formatDateTime(execution.periodEnd);
  return end === null ? `${start}부터` : `${start} ~ ${end}`;
}

function formatProgress(execution: QuestExecutionResponse): string | null {
  if (execution.questTypeSnapshot === 'CHECK') {
    if (execution.targetCount === null) return null;
    return `${execution.actualCount ?? 0} / ${execution.targetCount}회`;
  }

  if (execution.targetDuration === null) return null;
  return `${execution.actualDuration ?? 0} / ${execution.targetDuration}분`;
}

interface HistoryListProps {
  data: QuestExecutionHistoryResponse | undefined;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  isFetching?: boolean;
  onRetry: () => void;
}

function HistoryItem({ execution }: { execution: QuestExecutionResponse }) {
  const StatusIcon = statusIcons[execution.status];
  const progress = formatProgress(execution);
  const completedAt = formatDateTime(execution.completedAt);

  return (
    <li className="history-list__item">
      <article className="history-entry">
        <div className="history-entry__icon" aria-hidden="true">
          {execution.questTypeSnapshot === 'CHECK' ? <ClipboardCheck size={20} /> : <Clock3 size={20} />}
        </div>
        <div className="history-entry__content">
          <div className="history-entry__heading">
            <div>
              <h3>{execution.questTitleSnapshot}</h3>
              <span className="history-entry__type">{questTypeLabels[execution.questTypeSnapshot]}</span>
            </div>
            <span className={`history-entry__status history-entry__status--${execution.status.toLowerCase()}`}>
              <StatusIcon aria-hidden="true" size={14} />
              {statusLabels[execution.status]}
            </span>
          </div>
          <dl className="history-entry__details">
            <div><dt>수행 기간</dt><dd>{formatPeriod(execution)}</dd></div>
            {completedAt !== null && <div><dt>완료 시각</dt><dd>{completedAt}</dd></div>}
            {progress !== null && <div><dt>수행량</dt><dd>{progress}</dd></div>}
            <div><dt>획득 EXP</dt><dd>{execution.earnedExp === null ? '-' : `${execution.earnedExp} EXP`}</dd></div>
          </dl>
        </div>
      </article>
    </li>
  );
}

export function HistoryList({ data, isLoading, isError, error, isFetching = false, onRetry }: HistoryListProps) {
  if (isLoading) {
    return <LoadingState className="history-list__state" message="Quest 수행 이력을 불러오는 중입니다." />;
  }

  if (isError) {
    return (
      <ErrorState
        className="history-list__state"
        message={error instanceof Error ? error.message : 'Quest 수행 이력을 불러오지 못했습니다.'}
        onRetry={onRetry}
        retrying={isFetching}
      />
    );
  }

  const executions = data?.content ?? [];

  if (executions.length === 0) {
    return <EmptyState className="history-list__state" icon={<HistoryIcon aria-hidden="true" size={24} />} message="선택한 기간에 Quest 수행 이력이 없습니다." />;
  }

  return (
    <section className="history-list" aria-labelledby="history-list-title" aria-busy={isFetching}>
      <div className="history-list__header">
        <div>
          <span className="page-placeholder__eyebrow">QUEST HISTORY</span>
          <h2 id="history-list-title">Quest 수행 이력</h2>
          <p>완료하거나 기록으로 남은 Quest 수행 내역을 확인하세요.</p>
        </div>
        <span className="history-list__count">{data?.totalElements ?? executions.length}개</span>
      </div>
      {isFetching && <LoadingState className="history-list__refresh" compact message="이력 갱신 중" />}
      <ul className="history-list__items">
        {executions.map((execution) => <HistoryItem key={execution.questExecutionId} execution={execution} />)}
      </ul>
    </section>
  );
}
