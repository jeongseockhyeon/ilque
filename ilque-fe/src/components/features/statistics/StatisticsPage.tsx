import { BarChart3, ChevronLeft, ChevronRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import { DailyStatisticsPanel } from './DailyStatisticsPanel'
import { WeeklyStatisticsPanel } from './WeeklyStatisticsPanel'

import './StatisticsPage.css'

type StatisticsTab = 'daily' | 'weekly' | 'monthly'

interface SeoulDateParts {
  year: number
  month: number
  day: number
}

function getSeoulDateParts(date: Date): SeoulDateParts {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(date)
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, Number(value)]))
  return { year: values.year, month: values.month, day: values.day }
}

function toDateKey({ year, month, day }: SeoulDateParts): string {
  return `${year.toString().padStart(4, '0')}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`
}

function getTodayKey(): string {
  return toDateKey(getSeoulDateParts(new Date()))
}

function parseDateKey(value: string): SeoulDateParts {
  const [year, month, day] = value.split('-').map(Number)
  return { year, month, day }
}

function dateFromKey(value: string): Date {
  const { year, month, day } = parseDateKey(value)
  return new Date(Date.UTC(year, month - 1, day))
}

function addDays(value: string, amount: number): string {
  const date = dateFromKey(value)
  date.setUTCDate(date.getUTCDate() + amount)
  return date.toISOString().slice(0, 10)
}

function getWeekStart(value: string): string {
  const date = dateFromKey(value)
  const day = date.getUTCDay()
  const daysSinceMonday = day === 0 ? 6 : day - 1
  return addDays(value, -daysSinceMonday)
}

function getMonthKey(value: string): string {
  return value.slice(0, 7)
}

function shiftMonth(value: string, amount: number): string {
  const [year, month] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1 + amount, 1))
  return date.toISOString().slice(0, 7)
}

function formatDailyPeriod(value: string): string {
  const { year, month, day } = parseDateKey(value)
  return `${year}년 ${month}월 ${day}일`
}

function formatWeeklyPeriod(value: string): string {
  const end = addDays(value, 6)
  const startParts = parseDateKey(value)
  const endParts = parseDateKey(end)
  const start = `${startParts.year}년 ${startParts.month}월 ${startParts.day}일`
  const finish = startParts.year === endParts.year
    ? `${endParts.month}월 ${endParts.day}일`
    : `${endParts.year}년 ${endParts.month}월 ${endParts.day}일`
  return `${start} ~ ${finish}`
}

function formatMonthlyPeriod(value: string): string {
  const [year, month] = value.split('-').map(Number)
  return `${year}년 ${month}월`
}

const tabs: Array<{ key: StatisticsTab; label: string; description: string }> = [
  { key: 'daily', label: '일간', description: '특정 날짜의 수행 결과' },
  { key: 'weekly', label: '주간', description: '요일별 활동 추이' },
  { key: 'monthly', label: '월간', description: '날짜별 활동 추이' },
]

export function StatisticsPage() {
  const today = useMemo(() => getTodayKey(), [])
  const [activeTab, setActiveTab] = useState<StatisticsTab>('weekly')
  const [dailyDate, setDailyDate] = useState(today)
  const [weeklyStartDate, setWeeklyStartDate] = useState(getWeekStart(today))
  const [monthlyMonth, setMonthlyMonth] = useState(getMonthKey(today))

  const periodLabel = activeTab === 'daily'
    ? formatDailyPeriod(dailyDate)
    : activeTab === 'weekly'
      ? formatWeeklyPeriod(weeklyStartDate)
      : formatMonthlyPeriod(monthlyMonth)

  const movePeriod = (amount: number) => {
    if (activeTab === 'daily') {
      setDailyDate((current) => addDays(current, amount))
      return
    }
    if (activeTab === 'weekly') {
      setWeeklyStartDate((current) => addDays(current, amount * 7))
      return
    }
    setMonthlyMonth((current) => shiftMonth(current, amount))
  }

  const resetPeriod = () => {
    if (activeTab === 'daily') {
      setDailyDate(today)
      return
    }
    if (activeTab === 'weekly') {
      setWeeklyStartDate(getWeekStart(today))
      return
    }
    setMonthlyMonth(getMonthKey(today))
  }

  return (
    <main className="statistics-page" aria-labelledby="statistics-page-title">
      <header className="statistics-page__header">
        <div>
          <span className="page-placeholder__eyebrow">QUEST STATISTICS</span>
          <h1 id="statistics-page-title">활동 통계</h1>
          <p>Quest 수행 기록을 일간·주간·월간으로 확인하세요.</p>
        </div>
        <div className="statistics-page__icon" aria-hidden="true">
          <BarChart3 size={28} strokeWidth={1.6} />
        </div>
      </header>

      <div className="statistics-tabs" role="tablist" aria-label="통계 기간 단위">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            className={`statistics-tabs__tab${activeTab === tab.key ? ' statistics-tabs__tab--active' : ''}`}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.key}
            aria-controls={`statistics-panel-${tab.key}`}
            onClick={() => setActiveTab(tab.key)}
          >
            <span>{tab.label}</span>
            <small>{tab.description}</small>
          </button>
        ))}
      </div>

      <section className="statistics-period" aria-label={`${tabs.find((tab) => tab.key === activeTab)?.label} 기간 선택`}>
        <button type="button" className="statistics-period__button" onClick={() => movePeriod(-1)} aria-label="이전 기간">
          <ChevronLeft aria-hidden="true" size={18} />
          <span>이전 {activeTab === 'daily' ? '날짜' : activeTab === 'weekly' ? '주' : '달'}</span>
        </button>
        <div className="statistics-period__current" aria-live="polite">
          <strong>{periodLabel}</strong>
          <button type="button" onClick={resetPeriod}>이번 {activeTab === 'daily' ? '날짜' : activeTab === 'weekly' ? '주' : '달'}</button>
        </div>
        <button type="button" className="statistics-period__button" onClick={() => movePeriod(1)} aria-label="다음 기간">
          <span>다음 {activeTab === 'daily' ? '날짜' : activeTab === 'weekly' ? '주' : '달'}</span>
          <ChevronRight aria-hidden="true" size={18} />
        </button>
      </section>

      <section id={`statistics-panel-${activeTab}`} className={activeTab === 'daily' || activeTab === 'weekly' ? 'statistics-page__panel' : 'statistics-page__placeholder'} role="tabpanel" aria-label={`${periodLabel} 통계`}>
        {activeTab === 'daily' ? (
          <DailyStatisticsPanel date={dailyDate} />
        ) : activeTab === 'weekly' ? (
          <WeeklyStatisticsPanel startDate={weeklyStartDate} />
        ) : (
          <>
            <BarChart3 aria-hidden="true" size={32} strokeWidth={1.5} />
            <h2>{periodLabel} 통계</h2>
            <p>주간·월간 통계는 다음 단계에서 표시합니다.</p>
          </>
        )}
      </section>
    </main>
  )
}
