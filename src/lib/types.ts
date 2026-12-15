export type Domain = 'career' | 'investment' | 'health' | 'relationship'
export type GoalLevel = 'vision' | 'annual' | 'quarter' | 'month' | 'week'
export type OutcomeStatus = 'inProgress' | 'achieved' | 'partial' | 'missed' | 'adjusted' | 'dropped'
export type TaskStatus = 'todo' | 'done' | 'deferred' | 'cancelled'
export type LogStatus = 'completed' | 'minimum' | 'skipped' | 'rest'
export type RoutineFrequency = 'daily' | 'weekdays' | 'timesPerWeek'
export type ReviewType = 'daily' | 'weekly' | 'monthly' | 'annual'
export type JournalKind = 'memo' | 'thesis' | 'work' | 'reading' | 'reflection'

export interface Goal {
  id: string
  title: string
  detail: string
  domain: Domain
  level: GoalLevel
  periodKey: string
  start: string
  end: string
  criteria: string
  outcome: OutcomeStatus
  outcomeNote: string
  parentId?: string
  archived: boolean
  createdAt: string
  updatedAt: string
}

export interface TaskItem {
  id: string
  title: string
  note: string
  day: string
  priorityRank: number
  status: TaskStatus
  goalId?: string
  domain?: Domain
  carryCount: number
  carriedFrom?: string
  createdAt: string
  updatedAt: string
}

export interface Routine {
  id: string
  name: string
  domain: Domain
  subTag: string
  frequency: RoutineFrequency
  weekdayMask: number
  timesPerWeek: number
  unit: 'minutes' | 'count'
  targetAmount: number
  minimumAmount: number
  minimumLabel: string
  requiresAmount: boolean
  state: 'active' | 'paused' | 'archived'
  startDay: string
  goalId?: string
  createdAt: string
  updatedAt: string
}

export interface RoutineLog {
  id: string
  routineId: string
  day: string
  status: LogStatus
  amount: number
  note: string
  updatedAt: string
}

export interface Review {
  id: string
  type: ReviewType
  periodKey: string
  start: string
  end: string
  completed: boolean
  answers: Record<string, string>
  adjustments: { id: string; text: string; convertedId?: string; convertedKind?: string }[]
  goalOutcomes: Record<string, { outcome: OutcomeStatus; note: string }>
  snapshot?: unknown
  createdAt: string
  updatedAt: string
}

export interface JournalEntry {
  id: string
  kind: JournalKind
  title: string
  body: string
  domain?: Domain
  tags: string
  goalId?: string
  entryDate: string
  createdAt: string
  updatedAt: string
}

export interface AppSettings {
  quarters: boolean
  appearance: 'system' | 'light' | 'dark'
}

export interface AppData {
  version: 1
  goals: Goal[]
  tasks: TaskItem[]
  routines: Routine[]
  logs: RoutineLog[]
  reviews: Review[]
  journals: JournalEntry[]
  settings: AppSettings
}

export const DOMAINS: Domain[] = ['career', 'investment', 'health', 'relationship']
export const DOMAIN_LABEL: Record<Domain, string> = {
  career: '커리어',
  investment: '투자',
  health: '건강',
  relationship: '관계',
}
export const LEVEL_LABEL: Record<GoalLevel, string> = {
  vision: '비전',
  annual: '연간',
  quarter: '분기',
  month: '월간',
  week: '주간',
}
export const OUTCOME_LABEL: Record<OutcomeStatus, string> = {
  inProgress: '진행 중',
  achieved: '달성',
  partial: '부분 달성',
  missed: '미달성',
  adjusted: '조정됨',
  dropped: '중단됨',
}
export const LOG_LABEL: Record<LogStatus, string> = {
  completed: '완료',
  minimum: '최소 완료',
  skipped: '건너뜀',
  rest: '휴식일',
}
export const REVIEW_LABEL: Record<ReviewType, string> = {
  daily: '일간',
  weekly: '주간',
  monthly: '월간',
  annual: '연간',
}
export const KIND_LABEL: Record<JournalKind, string> = {
  memo: '메모',
  thesis: '투자 가설',
  work: '업무 통찰',
  reading: '독서',
  reflection: '성찰',
}

export const emptyData = (): AppData => ({
  version: 1,
  goals: [],
  tasks: [],
  routines: [],
  logs: [],
  reviews: [],
  journals: [],
  settings: { quarters: false, appearance: 'system' },
})
