import { CheckCircle2, History as HistoryIcon, Trophy } from 'lucide-react'
import { useRef, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'

import type { MonthlyStatisticsResponse, StatisticsDayResponse } from '../../../api/types'
import { useMonthlyStatisticsQuery } from '../../../hooks/useStatisticsQuery'
import { EmptyState, ErrorState, LoadingState } from '../../common/DataState'

import './MonthlyStatisticsPanel.css'

const numberFormatter = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 1 })

function getChartWidth(dayCount: number): number {
  return Math.max(900, dayCount * 30 + Math.max(0, dayCount - 1) * 8)
}

function formatDate(value: string | null): string {
  if (value === null) return '-'
  const [, month, day] = value.split('-').map(Number)
  return `${month}월 ${day}일`
}

function SummaryCard({ label, value, tone = '' }: { label: string; value: string; tone?: string }) {
  return (
    <article className={`monthly-statistics-summary__card${tone ? ` monthly-statistics-summary__card--${tone}` : ''}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  )
}

interface DragScrollProps {
  children: ReactNode
  ariaLabel: string
}

function DragScroll({ children, ariaLabel }: DragScrollProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<{ pointerId: number; startX: number; startScrollLeft: number } | null>(null)

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || scrollRef.current === null) return
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScrollLeft: scrollRef.current.scrollLeft,
    }
    scrollRef.current.setPointerCapture(event.pointerId)
    scrollRef.current.classList.add('monthly-statistics-chart__scroll--dragging')
  }

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (dragRef.current === null || scrollRef.current === null) return
    event.preventDefault()
    const distance = event.clientX - dragRef.current.startX
    scrollRef.current.scrollLeft = dragRef.current.startScrollLeft - distance
  }

  const stopDragging = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (dragRef.current === null || scrollRef.current === null) return
    if (scrollRef.current.hasPointerCapture(dragRef.current.pointerId)) {
      scrollRef.current.releasePointerCapture(dragRef.current.pointerId)
    }
    dragRef.current = null
    scrollRef.current.classList.remove('monthly-statistics-chart__scroll--dragging')
    event.currentTarget.blur()
  }

  return (
    <div
      ref={scrollRef}
      className="monthly-statistics-chart__scroll"
      role="region"
      aria-label={ariaLabel}
      tabIndex={0}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={stopDragging}
      onPointerCancel={stopDragging}
      onDragStart={(event) => event.preventDefault()}
    >
      {children}
    </div>
  )
}

function StatusLegend() {
  return (
    <div className="monthly-statistics-chart__legend" aria-label="수행 상태 범례">
      <span><i className="monthly-statistics-chart__swatch monthly-statistics-chart__swatch--completed" />완료</span>
      <span><i className="monthly-statistics-chart__swatch monthly-statistics-chart__swatch--skipped" />건너뜀</span>
      <span><i className="monthly-statistics-chart__swatch monthly-statistics-chart__swatch--missed" />놓침</span>
      <span><i className="monthly-statistics-chart__swatch monthly-statistics-chart__swatch--rest" />휴식일</span>
    </div>
  )
}

function StatusChart({ days }: { days: StatisticsDayResponse[] }) {
  const maxCount = Math.max(
    1,
    ...days.map((day) => Math.max(day.completedCount, day.skippedCount, day.missedCount, day.restDayCount)),
  )
  const chartWidth = getChartWidth(days.length)

  return (
    <section className="monthly-statistics-chart" aria-labelledby="monthly-status-chart-title">
      <div className="monthly-statistics-chart__heading">
        <div>
          <span className="page-placeholder__eyebrow">DAILY STATUS</span>
          <h3 id="monthly-status-chart-title">날짜별 수행 결과</h3>
        </div>
        <StatusLegend />
      </div>
      <DragScroll ariaLabel="날짜별 Quest 상태별 수행 횟수 그래프. 좌우로 드래그하여 확인할 수 있습니다.">
        <div className="monthly-statistics-status-chart" style={{ width: chartWidth, gridTemplateColumns: `repeat(${days.length}, minmax(30px, 1fr))` }} role="img" aria-label="날짜별 Quest 상태별 수행 횟수 그래프">
          {days.map((day) => {
            const bars = [
              { key: 'completed', value: day.completedCount, className: 'completed', label: '완료' },
              { key: 'skipped', value: day.skippedCount, className: 'skipped', label: '건너뜀' },
              { key: 'missed', value: day.missedCount, className: 'missed', label: '놓침' },
              { key: 'rest', value: day.restDayCount, className: 'rest', label: '휴식일' },
            ]
            return (
              <div className="monthly-statistics-status-chart__day" key={day.date}>
                <div className="monthly-statistics-status-chart__bars">
                  {bars.map((bar) => (
                    <div className="monthly-statistics-status-chart__bar-track" key={bar.key} title={`${bar.label} ${bar.value}개`}>
                      <div
                        className={`monthly-statistics-status-chart__bar monthly-statistics-status-chart__bar--${bar.className}`}
                        style={{ height: `${(bar.value / maxCount) * 100}%` }}
                      />
                    </div>
                  ))}
                </div>
                <strong>{day.date.slice(8)}</strong>
              </div>
            )
          })}
        </div>
      </DragScroll>
    </section>
  )
}

function ExpChart({ days }: { days: StatisticsDayResponse[] }) {
  const maxExp = Math.max(1, ...days.map((day) => day.earnedExp))
  const chartWidth = getChartWidth(days.length)

  return (
    <section className="monthly-statistics-chart" aria-labelledby="monthly-exp-chart-title">
      <div className="monthly-statistics-chart__heading">
        <div>
          <span className="page-placeholder__eyebrow">DAILY EXP</span>
          <h3 id="monthly-exp-chart-title">날짜별 획득 EXP</h3>
        </div>
        <span className="monthly-statistics-chart__total">월간 {days.reduce((sum, day) => sum + day.earnedExp, 0)} EXP</span>
      </div>
      <DragScroll ariaLabel="날짜별 획득 EXP 그래프. 좌우로 드래그하여 확인할 수 있습니다.">
        <div className="monthly-statistics-exp-chart" style={{ width: chartWidth, gridTemplateColumns: `repeat(${days.length}, minmax(30px, 1fr))` }} role="img" aria-label="날짜별 획득 EXP 그래프">
          {days.map((day) => (
            <div className="monthly-statistics-exp-chart__day" key={day.date}>
              <div className="monthly-statistics-exp-chart__track" title={`${day.earnedExp} EXP`}>
                <div className="monthly-statistics-exp-chart__bar" style={{ height: `${(day.earnedExp / maxExp) * 100}%` }} />
              </div>
              <strong>{day.date.slice(8)}</strong>
              <small>{day.earnedExp}</small>
            </div>
          ))}
        </div>
      </DragScroll>
    </section>
  )
}

interface MonthlyStatisticsPanelProps {
  month: string
}

export function MonthlyStatisticsPanel({ month }: MonthlyStatisticsPanelProps) {
  const query = useMonthlyStatisticsQuery({ month })
  const data: MonthlyStatisticsResponse | undefined = query.data

  if (query.isLoading && data === undefined) {
    return <LoadingState className="monthly-statistics-panel__state" message="월간 통계를 불러오는 중입니다." />
  }

  if (query.isError && data === undefined) {
    return (
      <ErrorState
        className="monthly-statistics-panel__state"
        message={query.error instanceof Error ? query.error.message : '월간 통계를 불러오지 못했습니다.'}
        onRetry={() => void query.refetch()}
        retrying={query.isFetching}
      />
    )
  }

  if (data === undefined) return null

  const { summary, days, mostCompletedDate } = data

  if (summary.totalCount === 0) {
    return <EmptyState className="monthly-statistics-panel__state" icon={<HistoryIcon aria-hidden="true" size={24} />} message="선택한 달에 Quest 수행 기록이 없습니다." />
  }

  return (
    <section className="monthly-statistics-panel" aria-labelledby="monthly-statistics-title" aria-busy={query.isFetching}>
      {query.isError && (
        <ErrorState
          className="monthly-statistics-panel__inline-state"
          compact
          message={query.error instanceof Error ? query.error.message : '월간 통계를 갱신하지 못했습니다.'}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      )}
      {query.isFetching && <LoadingState className="monthly-statistics-panel__inline-state" compact message="월간 통계 갱신 중" />}

      <div className="monthly-statistics-panel__heading">
        <div>
          <span className="page-placeholder__eyebrow">MONTHLY SUMMARY</span>
          <h2 id="monthly-statistics-title">월간 요약</h2>
          <p>선택한 달의 확정된 Quest 수행 결과입니다.</p>
        </div>
        <CheckCircle2 aria-hidden="true" className="monthly-statistics-panel__heading-icon" size={28} />
      </div>

      <div className="monthly-statistics-summary">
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

      <section className="monthly-statistics-achievement" aria-labelledby="monthly-achievement-title">
        <div className="monthly-statistics-achievement__icon" aria-hidden="true"><Trophy size={22} /></div>
        <div>
          <span className="page-placeholder__eyebrow">MONTHLY HIGHLIGHT</span>
          <h3 id="monthly-achievement-title">가장 많이 완료한 날짜</h3>
          <p>{mostCompletedDate === null ? '완료 기록이 없습니다.' : `${formatDate(mostCompletedDate)}에 가장 많은 Quest를 완료했습니다.`}</p>
        </div>
      </section>

      <StatusChart days={days} />
      <ExpChart days={days} />
    </section>
  )
}
