import {
  addDays,
  addMonths,
  format,
  getISOWeek,
  getISOWeekYear,
  startOfDay,
  startOfISOWeek,
  startOfMonth,
  startOfYear,
} from 'date-fns'

export type Period = { key: string; start: Date; end: Date }

export function dayKey(d: Date) {
  return format(startOfDay(d), 'yyyy-MM-dd')
}

export function parseDay(key: string) {
  const [y, m, d] = key.split('-').map(Number)
  return startOfDay(new Date(y, m - 1, d))
}

export function weekdayBit(d: Date) {
  // Mon=1 ... Sun=64
  const js = d.getDay()
  return 1 << ((js + 6) % 7)
}

export function periodForLevel(
  level: 'vision' | 'annual' | 'quarter' | 'month' | 'week' | 'daily',
  date: Date,
): Period {
  const d = startOfDay(date)
  if (level === 'vision') return { key: 'vision', start: new Date(2000, 0, 1), end: new Date(2100, 0, 1) }
  if (level === 'daily') {
    const start = d
    return { key: dayKey(start), start, end: addDays(start, 1) }
  }
  if (level === 'week') {
    const start = startOfISOWeek(d)
    return {
      key: `${getISOWeekYear(d)}-W${String(getISOWeek(d)).padStart(2, '0')}`,
      start,
      end: addDays(start, 7),
    }
  }
  if (level === 'month') {
    const start = startOfMonth(d)
    return { key: format(start, 'yyyy-MM'), start, end: addMonths(start, 1) }
  }
  if (level === 'quarter') {
    const q = Math.floor(d.getMonth() / 3)
    const start = new Date(d.getFullYear(), q * 3, 1)
    return { key: `${d.getFullYear()}-Q${q + 1}`, start, end: addMonths(start, 3) }
  }
  const start = startOfYear(d)
  return { key: String(d.getFullYear()), start, end: addMonths(start, 12) }
}

export function contains(period: Period, day: string | Date) {
  const t = typeof day === 'string' ? parseDay(day) : startOfDay(day)
  return t >= period.start && t < period.end
}

export function weekdayLabel(d: Date) {
  return ['일', '월', '화', '수', '목', '금', '토'][d.getDay()]
}
