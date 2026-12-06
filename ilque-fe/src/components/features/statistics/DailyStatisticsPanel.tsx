import { CheckCircle2, ClipboardCheck, Clock3, History as HistoryIcon, Moon, SkipForward, XCircle } from 'lucide-react'

import type { DailyStatisticsResponse, QuestExecutionResponse, QuestExecutionStatus } from '../../../api/types'
import { useDailyStatisticsQuery } from '../../../hooks/useStatisticsQuery'
import { EmptyState, ErrorState, LoadingState } from '../../common/DataState'

import './DailyStatisticsPanel.css'

const statusLabels: Record<QuestExecutionStatus, string> = {
  PENDING: '대기 중',
  IN_PROGRESS: '진행 중',
  COMPLETED: '완료',
  MISSED: '놓침',
  SKIPPED: '건너뜀',
  REST_DAY: '휴식일',
}

const statusIcons: Record<QuestExecutionStatus, typeof CheckCircle2> = {
  PENDING: Clock3,
  IN_PROGRESS: Clock3,
  COMPLETED: CheckCircle2,
  MISSED: XCircle,
  SKIPPED: SkipForward,
  REST_DAY: Moon,
}

const dateTimeFormatter = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})

const numberFormatter = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 1 })

function formatDateTime(value: string | null): string | null {
  return value === null ? null : dateTimeFormatter.format(new Date(value))
}

function formatProgress(execution: QuestExecutionResponse): string | null {
  if (execution.questTypeSnapshot === 'CHECK') {
    if (execution.targetCount === null) return null
    return `${execution.actualCount ?? 0} / ${execution.targetCount}회`
  }

  if (execution.targetDuration === null) return null
  return `${execution.actualDuration ?? 0} / ${execution.targetDuration}분`
}

function SummaryCard({ label, value, tone = '' }: { label: string; value: string; tone?: string }) {
  return (
    <article className={`daily-statistics-summary__card${tone ? ` daily-statistics-summary__card--${tone}` : ''}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  )
}

function DailyExecutionItem({ execution }: { execution: QuestExecutionResponse }) {
  const StatusIcon = statusIcons[execution.status]
  const progress = formatProgress(execution)
  const completedAt = formatDateTime(execution.completedAt)
  const periodStart = formatDateTime(execution.periodStart)
  const periodEnd = formatDateTime(execution.periodEnd)

  return (
    <li className="daily-statistics-list__item">
      <article className="daily-statistics-entry">
        <div className="daily-statistics-entry__icon" aria-hidden="true">
          {execution.questTypeSnapshot === 'CHECK' ? <ClipboardCheck size={20} /> : <Clock3 size={20} />}
        </div>
        <div className="daily-statistics-entry__content">
          <div className="daily-statistics-entry__heading">
            <h3>{execution.questTitleSnapshot}</h3>
            <span className={`daily-statistics-entry__status daily-statistics-entry__status--${execution.status.toLowerCase()}`}>
              <StatusIcon aria-hidden="true" size={14} />
              {statusLabels[execution.status]}
            </span>
          </div>
          <dl className="daily-statistics-entry__details">
            <div><dt>수행 기간</dt><dd>{periodEnd === null ? `${periodStart}부터` : `${periodStart} ~ ${periodEnd}`}</dd></div>
            {completedAt !== null && <div><dt>완료 시각</dt><dd>{completedAt}</dd></div>}
            {progress !== null && <div><dt>수행량</dt><dd>{progress}</dd></div>}
            <div><dt>획득 EXP</dt><dd>{execution.earnedExp === null ? '-' : `${execution.earnedExp} EXP`}</dd></div>
          </dl>
        </div>
      </article>
    </li>
  )
}

interface DailyStatisticsPanelProps {
  date: string
}

export function DailyStatisticsPanel({ date }: DailyStatisticsPanelProps) {
  const query = useDailyStatisticsQuery({ date }, true)
  const data: DailyStatisticsResponse | undefined = query.data

  if (query.isLoading && data === undefined) {
    return <LoadingState className="daily-statistics-panel__state" message="일간 통계를 불러오는 중입니다." />
  }

  if (query.isError && data === undefined) {
    return (
      <ErrorState
        className="daily-statistics-panel__state"
        message={query.error instanceof Error ? query.error.message : '일간 통계를 불러오지 못했습니다.'}
        onRetry={() => void query.refetch()}
        retrying={query.isFetching}
      />
    )
  }

  if (data === undefined) return null

  const { summary, executions } = data
  const completionRate = `${numberFormatter.format(summary.completionRate)}%`

  return (
    <section className="daily-statistics-panel" aria-labelledby="daily-statistics-title" aria-busy={query.isFetching}>
      {query.isError && (
        <ErrorState
          className="daily-statistics-panel__inline-state"
          compact
          message={query.error instanceof Error ? query.error.message : '일간 통계를 갱신하지 못했습니다.'}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      )}
      {query.isFetching && <LoadingState className="daily-statistics-panel__inline-state" compact message="일간 통계 갱신 중" />}

      <div className="daily-statistics-panel__heading">
        <div>
          <span className="page-placeholder__eyebrow">DAILY SUMMARY</span>
          <h2 id="daily-statistics-title">일간 요약</h2>
          <p>선택한 날짜의 확정된 Quest 수행 결과입니다.</p>
        </div>
      </div>

      <div className="daily-statistics-summary">
        <SummaryCard label="전체 수행" value={`${summary.totalCount}개`} />
        <SummaryCard label="완료" value={`${summary.completedCount}개`} tone="success" />
        <SummaryCard label="건너뜀" value={`${summary.skippedCount}개`} tone="warning" />
        <SummaryCard label="놓침" value={`${summary.missedCount}개`} tone="danger" />
        <SummaryCard label="휴식일" value={`${summary.restDayCount}개`} tone="muted" />
        <SummaryCard label="완료율" value={completionRate} tone="accent" />
        <SummaryCard label="획득 EXP" value={`${summary.earnedExp} EXP`} tone="accent" />
        <SummaryCard label="Current Streak" value={`${summary.currentStreak}일`} />
        <SummaryCard label="Longest Streak" value={`${summary.longestStreak}일`} />
      </div>

      {executions.length === 0 ? (
        <EmptyState className="daily-statistics-panel__state" icon={<HistoryIcon aria-hidden="true" size={24} />} message="선택한 날짜에 Quest 수행 기록이 없습니다." />
      ) : (
        <section className="daily-statistics-list" aria-labelledby="daily-statistics-list-title">
          <div className="daily-statistics-panel__heading">
            <div>
              <span className="page-placeholder__eyebrow">QUEST EXECUTIONS</span>
              <h2 id="daily-statistics-list-title">Quest 수행 결과</h2>
              <p>완료, 건너뜀, 놓침, 휴식일로 확정된 기록입니다.</p>
            </div>
            <span className="daily-statistics-list__count">{executions.length}개</span>
          </div>
          <ul className="daily-statistics-list__items">
            {executions.map((execution) => <DailyExecutionItem key={execution.questExecutionId} execution={execution} />)}
          </ul>
        </section>
      )}
    </section>
  )
}
