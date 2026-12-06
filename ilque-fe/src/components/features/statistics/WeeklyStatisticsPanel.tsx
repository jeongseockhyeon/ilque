import { CheckCircle2, History as HistoryIcon } from 'lucide-react'

import type { StatisticsDayResponse, WeeklyStatisticsResponse } from '../../../api/types'
import { useWeeklyStatisticsQuery } from '../../../hooks/useStatisticsQuery'
import { EmptyState, ErrorState, LoadingState } from '../../common/DataState'

import './WeeklyStatisticsPanel.css'

const dayLabels: Record<string, string> = {
  MONDAY: '월',
  TUESDAY: '화',
  WEDNESDAY: '수',
  THURSDAY: '목',
  FRIDAY: '금',
  SATURDAY: '토',
  SUNDAY: '일',
}

const numberFormatter = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 1 })

function SummaryCard({ label, value, tone = '' }: { label: string; value: string; tone?: string }) {
  return (
    <article className={`weekly-statistics-summary__card${tone ? ` weekly-statistics-summary__card--${tone}` : ''}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  )
}

function StatusLegend() {
  return (
    <div className="weekly-statistics-chart__legend" aria-label="수행 상태 범례">
      <span><i className="weekly-statistics-chart__swatch weekly-statistics-chart__swatch--completed" />완료</span>
      <span><i className="weekly-statistics-chart__swatch weekly-statistics-chart__swatch--skipped" />건너뜀</span>
      <span><i className="weekly-statistics-chart__swatch weekly-statistics-chart__swatch--missed" />놓침</span>
      <span><i className="weekly-statistics-chart__swatch weekly-statistics-chart__swatch--rest" />휴식일</span>
    </div>
  )
}

function StatusChart({ days }: { days: StatisticsDayResponse[] }) {
  const maxCount = Math.max(
    1,
    ...days.map((day) => Math.max(day.completedCount, day.skippedCount, day.missedCount, day.restDayCount)),
  )

  return (
    <section className="weekly-statistics-chart" aria-labelledby="weekly-status-chart-title">
      <div className="weekly-statistics-chart__heading">
        <div>
          <span className="page-placeholder__eyebrow">DAILY STATUS</span>
          <h3 id="weekly-status-chart-title">요일별 수행 결과</h3>
        </div>
        <StatusLegend />
      </div>
      <div className="weekly-statistics-status-chart" role="img" aria-label="요일별 Quest 상태별 수행 횟수 그래프">
        {days.map((day) => {
          const bars = [
            { key: 'completed', label: '완료', value: day.completedCount, className: 'completed' },
            { key: 'skipped', label: '건너뜀', value: day.skippedCount, className: 'skipped' },
            { key: 'missed', label: '놓침', value: day.missedCount, className: 'missed' },
            { key: 'rest', label: '휴식일', value: day.restDayCount, className: 'rest' },
          ]
          return (
            <div className="weekly-statistics-status-chart__day" key={day.date}>
              <div className="weekly-statistics-status-chart__bars">
                {bars.map((bar) => (
                  <div className="weekly-statistics-status-chart__bar-track" key={bar.key} title={`${bar.label} ${bar.value}개`}>
                    <div
                      className={`weekly-statistics-status-chart__bar weekly-statistics-status-chart__bar--${bar.className}`}
                      style={{ height: `${(bar.value / maxCount) * 100}%` }}
                    />
                  </div>
                ))}
              </div>
              <strong>{dayLabels[day.dayOfWeek] ?? day.dayOfWeek}</strong>
              <small>{day.date.slice(8)}일</small>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function ExpChart({ days }: { days: StatisticsDayResponse[] }) {
  const maxExp = Math.max(1, ...days.map((day) => day.earnedExp))

  return (
    <section className="weekly-statistics-chart" aria-labelledby="weekly-exp-chart-title">
      <div className="weekly-statistics-chart__heading">
        <div>
          <span className="page-placeholder__eyebrow">DAILY EXP</span>
          <h3 id="weekly-exp-chart-title">요일별 획득 EXP</h3>
        </div>
        <span className="weekly-statistics-chart__total">주간 {days.reduce((sum, day) => sum + day.earnedExp, 0)} EXP</span>
      </div>
      <div className="weekly-statistics-exp-chart" role="img" aria-label="요일별 획득 EXP 그래프">
        {days.map((day) => (
          <div className="weekly-statistics-exp-chart__day" key={day.date}>
            <div className="weekly-statistics-exp-chart__track" title={`${day.earnedExp} EXP`}>
              <div className="weekly-statistics-exp-chart__bar" style={{ height: `${(day.earnedExp / maxExp) * 100}%` }} />
            </div>
            <strong>{dayLabels[day.dayOfWeek] ?? day.dayOfWeek}</strong>
            <small>{day.earnedExp} EXP</small>
          </div>
        ))}
      </div>
    </section>
  )
}

interface WeeklyStatisticsPanelProps {
  startDate: string
}

export function WeeklyStatisticsPanel({ startDate }: WeeklyStatisticsPanelProps) {
  const query = useWeeklyStatisticsQuery({ startDate })
  const data: WeeklyStatisticsResponse | undefined = query.data

  if (query.isLoading && data === undefined) {
    return <LoadingState className="weekly-statistics-panel__state" message="주간 통계를 불러오는 중입니다." />
  }

  if (query.isError && data === undefined) {
    return (
      <ErrorState
        className="weekly-statistics-panel__state"
        message={query.error instanceof Error ? query.error.message : '주간 통계를 불러오지 못했습니다.'}
        onRetry={() => void query.refetch()}
        retrying={query.isFetching}
      />
    )
  }

  if (data === undefined) return null

  const { summary, days } = data

  if (summary.totalCount === 0) {
    return <EmptyState className="weekly-statistics-panel__state" icon={<HistoryIcon aria-hidden="true" size={24} />} message="선택한 주에 Quest 수행 기록이 없습니다." />
  }

  return (
    <section className="weekly-statistics-panel" aria-labelledby="weekly-statistics-title" aria-busy={query.isFetching}>
      {query.isError && (
        <ErrorState
          className="weekly-statistics-panel__inline-state"
          compact
          message={query.error instanceof Error ? query.error.message : '주간 통계를 갱신하지 못했습니다.'}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      )}
      {query.isFetching && <LoadingState className="weekly-statistics-panel__inline-state" compact message="주간 통계 갱신 중" />}

      <div className="weekly-statistics-panel__heading">
        <div>
          <span className="page-placeholder__eyebrow">WEEKLY SUMMARY</span>
          <h2 id="weekly-statistics-title">주간 요약</h2>
          <p>월요일부터 일요일까지의 확정된 Quest 수행 결과입니다.</p>
        </div>
        <CheckCircle2 aria-hidden="true" className="weekly-statistics-panel__heading-icon" size={28} />
      </div>

      <div className="weekly-statistics-summary">
        <SummaryCard label="전체 수행" value={`${summary.totalCount}개`} />
        <SummaryCard label="완료" value={`${summary.completedCount}개`} tone="success" />
        <SummaryCard label="건너뜀" value={`${summary.skippedCount}개`} tone="warning" />
        <SummaryCard label="놓침" value={`${summary.missedCount}개`} tone="danger" />
        <SummaryCard label="휴식일" value={`${summary.restDayCount}개`} tone="muted" />
        <SummaryCard label="완료율" value={`${numberFormatter.format(summary.completionRate)}%`} tone="accent" />
        <SummaryCard label="획득 EXP" value={`${summary.earnedExp} EXP`} tone="accent" />
        <SummaryCard label="Current Streak" value={`${summary.currentStreak}일`} />
        <SummaryCard label="Longest Streak" value={`${summary.longestStreak}일`} />
      </div>

      <StatusChart days={days} />
      <ExpChart days={days} />
    </section>
  )
}
