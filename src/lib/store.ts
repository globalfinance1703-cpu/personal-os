import { emptyData, type AppData, type Domain, type Goal, type GoalLevel, type LogStatus, type OutcomeStatus, type Review, type ReviewType, type Routine, type TaskItem } from './types'
import { contains, dayKey, parseDay, periodForLevel, weekdayBit } from './periods'
import { addDays } from 'date-fns'

const KEY = 'personal-os-data-v1'
type Listener = () => void

let data: AppData = load()
const listeners = new Set<Listener>()

function load(): AppData {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return emptyData()
    const parsed = JSON.parse(raw) as AppData
    if (parsed.version !== 1) return emptyData()
    return { ...emptyData(), ...parsed }
  } catch {
    return emptyData()
  }
}

function persist() {
  localStorage.setItem(KEY, JSON.stringify(data))
  listeners.forEach((l) => l())
}

export function subscribe(listener: Listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getData() {
  return data
}

function uid() {
  return crypto.randomUUID()
}

function nowIso() {
  return new Date().toISOString()
}

export function replaceAll(next: AppData) {
  if (next.version !== 1) throw new Error('지원하지 않는 백업 버전입니다.')
  data = {
    ...emptyData(),
    ...next,
    settings: { ...emptyData().settings, ...next.settings },
  }
  persist()
}

export function exportJson() {
  return JSON.stringify({ ...data, exportedAt: nowIso() }, null, 2)
}

export function updateSettings(patch: Partial<AppData['settings']>) {
  data = { ...data, settings: { ...data.settings, ...patch } }
  persist()
}

export function addGoal(input: {
  title: string
  domain: Domain
  level: GoalLevel
  day?: Date
  parentId?: string
  criteria?: string
  detail?: string
}) {
  const day = input.day ?? new Date()
  const period = periodForLevel(input.level, day)
  const goal: Goal = {
    id: uid(),
    title: input.title.trim(),
    detail: input.detail?.trim() ?? '',
    domain: input.domain,
    level: input.level,
    periodKey: period.key,
    start: dayKey(period.start),
    end: dayKey(period.end),
    criteria: input.criteria?.trim() ?? '',
    outcome: 'inProgress',
    outcomeNote: '',
    parentId: input.parentId,
    archived: false,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  }
  data = { ...data, goals: [goal, ...data.goals] }
  persist()
  return goal
}

export function updateGoal(id: string, patch: Partial<Goal>) {
  data = {
    ...data,
    goals: data.goals.map((g) => (g.id === id ? { ...g, ...patch, updatedAt: nowIso() } : g)),
  }
  persist()
}

export function archiveGoal(id: string) {
  data = {
    ...data,
    goals: data.goals.map((g) => {
      if (g.id === id) return { ...g, archived: true, parentId: undefined, updatedAt: nowIso() }
      if (g.parentId === id) return { ...g, parentId: undefined, updatedAt: nowIso() }
      return g
    }),
    tasks: data.tasks.map((t) => (t.goalId === id ? { ...t, goalId: undefined, updatedAt: nowIso() } : t)),
    routines: data.routines.map((r) => (r.goalId === id ? { ...r, goalId: undefined, updatedAt: nowIso() } : r)),
    journals: data.journals.map((j) => (j.goalId === id ? { ...j, goalId: undefined, updatedAt: nowIso() } : j)),
  }
  persist()
}

export function addTask(input: {
  title: string
  day: string
  priorityRank?: number
  goalId?: string
  domain?: Domain
  note?: string
}) {
  const occupied = new Set(
    data.tasks
      .filter((t) => t.day === input.day && t.status !== 'cancelled' && t.status !== 'deferred' && t.priorityRank > 0)
      .map((t) => t.priorityRank),
  )
  let rank = input.priorityRank ?? 0
  if (rank > 0 && occupied.has(rank)) {
    rank = ([1, 2, 3] as const).find((n) => !occupied.has(n)) ?? 0
  }
  const goal = data.goals.find((g) => g.id === input.goalId)
  const task: TaskItem = {
    id: uid(),
    title: input.title.trim(),
    note: input.note?.trim() ?? '',
    day: input.day,
    priorityRank: rank,
    status: 'todo',
    goalId: input.goalId,
    domain: goal?.domain ?? input.domain,
    carryCount: 0,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  }
  data = { ...data, tasks: [task, ...data.tasks] }
  persist()
  return task
}

export function updateTask(id: string, patch: Partial<TaskItem>) {
  data = {
    ...data,
    tasks: data.tasks.map((t) => (t.id === id ? { ...t, ...patch, updatedAt: nowIso() } : t)),
  }
  persist()
}

export function toggleTask(id: string) {
  const task = data.tasks.find((t) => t.id === id)
  if (!task || task.status === 'cancelled') return
  updateTask(id, { status: task.status === 'done' ? 'todo' : 'done' })
}

export function carryTask(id: string, today: string) {
  const task = data.tasks.find((t) => t.id === id)
  if (!task) return
  const occupied = new Set(
    data.tasks
      .filter((t) => t.day === today && t.id !== id && t.status !== 'cancelled' && t.status !== 'deferred' && t.priorityRank > 0)
      .map((t) => t.priorityRank),
  )
  let rank = task.priorityRank
  if (rank > 0 && occupied.has(rank)) rank = ([1, 2, 3] as const).find((n) => !occupied.has(n)) ?? 0
  updateTask(id, {
    day: today,
    status: 'todo',
    priorityRank: rank,
    carryCount: task.carryCount + 1,
    carriedFrom: task.carriedFrom ?? task.day,
  })
}

export const ROUTINE_TEMPLATES: Omit<Routine, 'id' | 'createdAt' | 'updatedAt' | 'startDay' | 'state'>[] = [
  { name: '투자 연구', domain: 'investment', subTag: '', frequency: 'weekdays', weekdayMask: 31, timesPerWeek: 1, unit: 'minutes', targetAmount: 30, minimumAmount: 10, minimumLabel: '연구 메모', requiresAmount: false },
  { name: '주말 심층 연구', domain: 'investment', subTag: '', frequency: 'timesPerWeek', weekdayMask: 127, timesPerWeek: 1, unit: 'minutes', targetAmount: 120, minimumAmount: 30, minimumLabel: '정리', requiresAmount: false },
  { name: '근력운동', domain: 'health', subTag: '신체', frequency: 'timesPerWeek', weekdayMask: 127, timesPerWeek: 4, unit: 'minutes', targetAmount: 60, minimumAmount: 0, minimumLabel: '짧은 운동 또는 걷기', requiresAmount: false },
  { name: '유산소운동', domain: 'health', subTag: '신체', frequency: 'timesPerWeek', weekdayMask: 127, timesPerWeek: 2, unit: 'minutes', targetAmount: 30, minimumAmount: 15, minimumLabel: '걷기', requiresAmount: false },
  { name: '수면', domain: 'health', subTag: '신체', frequency: 'daily', weekdayMask: 127, timesPerWeek: 1, unit: 'minutes', targetAmount: 420, minimumAmount: 360, minimumLabel: '', requiresAmount: true },
  { name: '독서·성찰', domain: 'health', subTag: '정신', frequency: 'daily', weekdayMask: 127, timesPerWeek: 1, unit: 'minutes', targetAmount: 30, minimumAmount: 5, minimumLabel: '정리', requiresAmount: false },
  { name: '최우선 업무 먼저 수행', domain: 'career', subTag: '', frequency: 'weekdays', weekdayMask: 31, timesPerWeek: 1, unit: 'count', targetAmount: 1, minimumAmount: 1, minimumLabel: '최우선 과제 1개 착수', requiresAmount: false },
  { name: '가까운 사람과 교류', domain: 'relationship', subTag: '', frequency: 'timesPerWeek', weekdayMask: 127, timesPerWeek: 1, unit: 'count', targetAmount: 1, minimumAmount: 1, minimumLabel: '짧은 안부 연락', requiresAmount: false },
]

export function addRoutine(template: (typeof ROUTINE_TEMPLATES)[number], day = dayKey(new Date())) {
  const routine: Routine = {
    ...template,
    id: uid(),
    state: 'active',
    startDay: day,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  }
  data = { ...data, routines: [...data.routines, routine] }
  persist()
  return routine
}

export function updateRoutine(id: string, patch: Partial<Routine>) {
  data = {
    ...data,
    routines: data.routines.map((r) => (r.id === id ? { ...r, ...patch, updatedAt: nowIso() } : r)),
  }
  persist()
}

export function isRoutineDue(routine: Routine, day: string) {
  if (routine.state !== 'active') return false
  if (day < routine.startDay) return false
  const date = parseDay(day)
  if (routine.frequency === 'daily') return true
  if (routine.frequency === 'weekdays') return (routine.weekdayMask & weekdayBit(date)) !== 0
  const week = periodForLevel('week', date)
  const done = data.logs.filter(
    (l) => l.routineId === routine.id && contains(week, l.day) && (l.status === 'completed' || l.status === 'minimum'),
  ).length
  return done < routine.timesPerWeek || data.logs.some((l) => l.routineId === routine.id && l.day === day)
}

export function setRoutineLog(routineId: string, day: string, status: LogStatus | null, amount?: number, note = '') {
  const routine = data.routines.find((r) => r.id === routineId)
  if (!routine) return
  const existing = data.logs.find((l) => l.routineId === routineId && l.day === day)
  if (status === null) {
    data = { ...data, logs: data.logs.filter((l) => !(l.routineId === routineId && l.day === day)) }
    persist()
    return
  }
  const suggested = status === 'minimum' ? routine.minimumAmount : routine.targetAmount
  const row = {
    id: existing?.id ?? uid(),
    routineId,
    day,
    status,
    amount: status === 'completed' || status === 'minimum' ? (amount ?? suggested) : 0,
    note,
    updatedAt: nowIso(),
  }
  data = {
    ...data,
    logs: existing ? data.logs.map((l) => (l.id === existing.id ? row : l)) : [...data.logs, row],
  }
  persist()
}

export function goalProgress(goal: Goal): number | null {
  const parts: number[] = []
  const tasks = data.tasks.filter(
    (t) => t.goalId === goal.id && t.status !== 'cancelled' && t.status !== 'deferred' && t.day >= goal.start && t.day < goal.end,
  )
  if (tasks.length) parts.push(tasks.filter((t) => t.status === 'done').length / tasks.length)
  const children = data.goals.filter((g) => g.parentId === goal.id && !g.archived)
  if (children.length) {
    const rates = children.map(goalProgress).filter((v): v is number => v != null)
    if (rates.length) parts.push(rates.reduce((a, b) => a + b, 0) / rates.length)
  }
  const routines = data.routines.filter((r) => r.goalId === goal.id && r.state !== 'archived')
  if (routines.length) {
    const rates = routines
      .map((r) => routineRate(r, goal.start, goal.end))
      .filter((v): v is number => v != null)
    if (rates.length) parts.push(rates.reduce((a, b) => a + b, 0) / rates.length)
  }
  if (!parts.length) return null
  return parts.reduce((a, b) => a + b, 0) / parts.length
}

function routineRate(routine: Routine, start: string, end: string): number | null {
  let planned = 0
  let credited = 0
  let cursor = parseDay(start)
  const stop = parseDay(end)
  while (cursor < stop) {
    const weekEnd = periodForLevel('week', cursor).end
    const boundary = weekEnd < stop ? weekEnd : stop
    let eligible = 0
    let performed = 0
    while (cursor < boundary) {
      const key = dayKey(cursor)
      if (key >= routine.startDay && isScheduled(routine, key)) {
        const log = data.logs.find((l) => l.routineId === routine.id && l.day === key)
        if (log?.status === 'rest') {
          // rest excluded
        } else {
          eligible += 1
          if (log && (log.status === 'completed' || log.status === 'minimum')) performed += 1
        }
      }
      cursor = addDays(cursor, 1)
    }
    const quota = routine.frequency === 'timesPerWeek' ? Math.min(routine.timesPerWeek, eligible) : eligible
    planned += quota
    credited += Math.min(quota, performed)
  }
  return planned === 0 ? null : credited / planned
}

function isScheduled(routine: Routine, day: string) {
  if (routine.frequency === 'daily') return true
  if (routine.frequency === 'weekdays') return (routine.weekdayMask & weekdayBit(parseDay(day))) !== 0
  return true
}

export function upsertReview(type: ReviewType, day: Date) {
  const period = periodForLevel(type === 'daily' ? 'daily' : type === 'weekly' ? 'week' : type === 'monthly' ? 'month' : 'annual', day)
  const existing = data.reviews.find((r) => r.type === type && r.periodKey === period.key)
  if (existing) return existing
  const review = {
    id: uid(),
    type,
    periodKey: period.key,
    start: dayKey(period.start),
    end: dayKey(period.end),
    completed: false,
    answers: {},
    adjustments: [] as Review['adjustments'],
    goalOutcomes: {} as Review['goalOutcomes'],
    createdAt: nowIso(),
    updatedAt: nowIso(),
  }
  data = { ...data, reviews: [review, ...data.reviews] }
  persist()
  return review
}

export function updateReview(id: string, patch: Partial<AppData['reviews'][number]>) {
  data = {
    ...data,
    reviews: data.reviews.map((r) => (r.id === id ? { ...r, ...patch, updatedAt: nowIso() } : r)),
  }
  persist()
}

export function completeReview(id: string) {
  const review = data.reviews.find((r) => r.id === id)
  if (!review || review.completed) return
  const goals = periodGoals(review.type, review.periodKey)
  for (const goal of goals) {
    const outcome = review.goalOutcomes[goal.id]
    if (outcome) updateGoal(goal.id, { outcome: outcome.outcome, outcomeNote: outcome.note })
  }
  updateReview(id, { completed: true, snapshot: buildSnapshot(review) })
}

export function periodGoals(type: ReviewType, periodKey: string) {
  const level = type === 'weekly' ? 'week' : type === 'monthly' ? 'month' : type === 'annual' ? 'annual' : null
  if (!level) return []
  return data.goals.filter((g) => !g.archived && g.level === level && g.periodKey === periodKey)
}

function buildSnapshot(review: AppData['reviews'][number]) {
  const tasks = data.tasks.filter((t) => t.day >= review.start && t.day < review.end && t.status !== 'cancelled' && t.status !== 'deferred')
  return {
    tasksPlanned: tasks.length,
    tasksDone: tasks.filter((t) => t.status === 'done').length,
    priorityPlanned: tasks.filter((t) => t.priorityRank > 0).length,
    priorityDone: tasks.filter((t) => t.priorityRank > 0 && t.status === 'done').length,
  }
}

export function convertAdjustment(reviewId: string, adjustmentId: string, domain: Domain) {
  const review = data.reviews.find((r) => r.id === reviewId)
  const item = review?.adjustments.find((a) => a.id === adjustmentId)
  if (!review || !item || item.convertedId || !item.text.trim()) return
  const nextDay = parseDay(review.end)
  if (review.type === 'daily') {
    const task = addTask({ title: item.text.trim(), day: dayKey(nextDay), domain })
    updateReview(reviewId, {
      adjustments: review.adjustments.map((a) =>
        a.id === adjustmentId ? { ...a, convertedId: task.id, convertedKind: 'task' } : a,
      ),
    })
  } else {
    const level = review.type === 'weekly' ? 'week' : review.type === 'monthly' ? 'month' : 'annual'
    const goal = addGoal({ title: item.text.trim(), domain, level, day: nextDay })
    updateReview(reviewId, {
      adjustments: review.adjustments.map((a) =>
        a.id === adjustmentId ? { ...a, convertedId: goal.id, convertedKind: 'goal' } : a,
      ),
    })
  }
}

export function addJournal(input: { body: string; title?: string; kind?: AppData['journals'][number]['kind']; goalId?: string; domain?: Domain }) {
  const entry = {
    id: uid(),
    kind: input.kind ?? 'memo',
    title: input.title?.trim() ?? '',
    body: input.body.trim(),
    domain: input.domain,
    tags: '',
    goalId: input.goalId,
    entryDate: nowIso(),
    createdAt: nowIso(),
    updatedAt: nowIso(),
  }
  data = { ...data, journals: [entry, ...data.journals] }
  persist()
  return entry
}

export function updateJournal(id: string, patch: Partial<AppData['journals'][number]>) {
  data = {
    ...data,
    journals: data.journals.map((j) => (j.id === id ? { ...j, ...patch, updatedAt: nowIso() } : j)),
  }
  persist()
}

export function deleteJournal(id: string) {
  data = { ...data, journals: data.journals.filter((j) => j.id !== id) }
  persist()
}

export function setGoalOutcome(reviewId: string, goalId: string, outcome: OutcomeStatus, note = '') {
  const review = data.reviews.find((r) => r.id === reviewId)
  if (!review || review.completed) return
  updateReview(reviewId, {
    goalOutcomes: { ...review.goalOutcomes, [goalId]: { outcome, note } },
  })
}
