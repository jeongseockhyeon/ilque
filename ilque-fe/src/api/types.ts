/**
 * 공통 API 응답 타입.
 *
 * 백엔드의 공통 Response Envelope와 동일한 JSON 계약을 사용한다.
 * `ApiError`는 백엔드의 `ErrorDetail`에 대응하는 프론트엔드 측 타입 이름이다.
 */
export interface FieldViolation {
  field: string;
  message: string;
}

export interface ApiError {
  code: string;
  message: string;
  details: FieldViolation[] | null;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T | null;
  error: ApiError | null;
  timestamp: string;
}

export type QuestType = 'CHECK' | 'TIME_BASED';

export type QuestExecutionStatus =
  | 'PENDING'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'MISSED'
  | 'SKIPPED'
  | 'REST_DAY';

export interface QuestExecutionResponse {
  questExecutionId: number;
  questId: number | null;
  categoryId: number | null;
  originalQuestId: number;
  questTitleSnapshot: string;
  questTypeSnapshot: QuestType;
  periodStart: string;
  periodEnd: string | null;
  status: QuestExecutionStatus;
  startedAt: string | null;
  completedAt: string | null;
  targetCount: number | null;
  actualCount: number | null;
  targetDuration: number | null;
  actualDuration: number | null;
  baseExp: number;
  expPerMinute: number;
  completionBonus: number;
  earnedExp: number | null;
}

export interface CompleteExecutionRequest {
  actualCount?: number;
  actualDuration?: number;
  partialCompletion?: boolean;
}

export interface TodayResponse {
  executions: QuestExecutionResponse[];
  warnings: TodayQuestWarning[];
}

export interface TodayQuestWarning {
  questId: number;
  title: string;
  message: string;
}

export interface QuestExecutionHistoryResponse {
  content: QuestExecutionResponse[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
  hasNext: boolean;
}

export interface DashboardResponse {
  totalExp: number;
  level: number;
  currentLevelExp: number;
  nextLevelRequiredExp: number;
  currentStreak: number;
  longestStreak: number;
  nextResetAt: string | null;
}

export interface StatisticsSummary {
  totalCount: number;
  completedCount: number;
  skippedCount: number;
  missedCount: number;
  restDayCount: number;
  earnedExp: number;
  completionRate: number;
  currentStreak: number;
  longestStreak: number;
}

export interface DailyStatisticsResponse {
  date: string;
  summary: StatisticsSummary;
  executions: QuestExecutionResponse[];
}

export interface StatisticsDayResponse {
  date: string;
  dayOfWeek: string;
  completedCount: number;
  skippedCount: number;
  missedCount: number;
  restDayCount: number;
  earnedExp: number;
}

export interface WeeklyStatisticsResponse {
  weekStartDate: string;
  weekEndDate: string;
  summary: StatisticsSummary;
  days: StatisticsDayResponse[];
}

export interface MonthlyStatisticsResponse {
  month: string;
  summary: StatisticsSummary;
  days: StatisticsDayResponse[];
  mostCompletedDate: string | null;
}

export interface QuickTodoResponse {
  quickTodoId: number;
  title: string;
  createdAt: string;
  completedAt: string | null;
  active: boolean;
}

export type CalendarEventType = 'GENERAL' | 'GAME_EVENT' | 'GAME_PICKUP' | 'GAME_UPDATE';

export interface CalendarEventResponse {
  calendarEventId: number;
  title: string;
  description: string | null;
  eventType: CalendarEventType;
  startAt: string;
  endAt: string | null;
  allDay: boolean;
  categoryId: number | null;
  reminderAt: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryResponse {
  categoryId: number;
  name: string;
  description: string | null;
  active: boolean;
}

export type ResetType = 'DAILY' | 'WEEKLY' | 'CUSTOM';

export type IntervalUnit = 'DAY' | 'WEEK';

export type WeekStartDay =
  | 'MONDAY'
  | 'TUESDAY'
  | 'WEDNESDAY'
  | 'THURSDAY'
  | 'FRIDAY'
  | 'SATURDAY'
  | 'SUNDAY';

export interface ResetPolicyResponse {
  resetPolicyId: number;
  name: string;
  resetType: ResetType;
  resetTime: string;
  timezone: string;
  weekStartDay: WeekStartDay | null;
  active: boolean;
  interval: number | null;
  intervalUnit: IntervalUnit | null;
}

export interface QuestReferenceResponse {
  questId: number;
  resetPolicyId: number | null;
  active: boolean;
}

export type RecurrenceType = 'ONCE' | 'DAILY' | 'WEEKLY' | 'CUSTOM';

export type Difficulty = 'EASY' | 'NORMAL' | 'HARD' | 'EPIC';

export interface QuestResponse {
  questId: number;
  title: string;
  description: string | null;
  questType: QuestType;
  recurrenceType: RecurrenceType;
  difficulty: Difficulty;
  categoryId: number | null;
  resetPolicyId: number | null;
  customDays: WeekStartDay[];
  targetCount: number | null;
  targetTimeMinutes: number | null;
  baseExp: number;
  expPerMinute: number;
  active: boolean;
}

export interface QuestDetailResponse extends QuestResponse {
  category: CategoryResponse | null;
  resetPolicy: ResetPolicyResponse | null;
}

export interface QuestRequest {
  title: string;
  description: string | null;
  questType: QuestType;
  recurrenceType: RecurrenceType;
  difficulty: Difficulty;
  categoryId: number;
  resetPolicyId?: number;
  customDays?: WeekStartDay[];
  targetCount?: number;
  targetTimeMinutes?: number;
}

/** Quest 정의를 부분 수정하는 요청입니다. 명시된 필드만 서버에 반영됩니다. */
export interface QuestPatchRequest {
  title?: string | null;
  description?: string | null;
  questType?: QuestType;
  recurrenceType?: RecurrenceType;
  difficulty?: Difficulty;
  categoryId?: number | null;
  resetPolicyId?: number | null;
  customDays?: WeekStartDay[] | null;
  targetCount?: number | null;
  targetTimeMinutes?: number | null;
  active?: boolean;
}
