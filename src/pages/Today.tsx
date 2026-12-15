import { useMemo, useState } from 'react'
import { format } from 'date-fns'
import { ko } from 'date-fns/locale'
import { useAppData } from '../hooks'
import {
  addGoal,
  addJournal,
  addTask,
  carryTask,
  isRoutineDue,
  setRoutineLog,
  toggleTask,
  updateTask,
} from '../lib/store'
import { dayKey, periodForLevel, weekdayLabel } from '../lib/periods'
import { Card, DomainDot, PageTitle, Sheet } from '../components/ui'
import type { Domain, LogStatus } from '../lib/types'
import { DOMAIN_LABEL, LOG_LABEL } from '../lib/types'

export function TodayPage({ onOpenSettings, onOpenReview }: { onOpenSettings: () => void; onOpenReview: () => void }) {
  const data = useAppData()
  const [offset, setOffset] = useState(0)
  const day = useMemo(() => {
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    d.setDate(d.getDate() + offset)
    return d
  }, [offset])
  const key = dayKey(day)
  const todayKey = dayKey(new Date())
  const week = periodForLevel('week', day)
  const missions = data.goals.filter(
    (g) => !g.archived && g.level === 'week' && g.periodKey === week.key && g.outcome === 'inProgress',
  )
  const dayTasks = data.tasks.filter((t) => t.day === key && (t.status === 'todo' || t.status === 'done'))
  const priorities = [1, 2, 3].map((rank) => dayTasks.find((t) => t.priorityRank === rank))
  const others = dayTasks.filter((t) => t.priorityRank === 0)
  const overdue = data.tasks.filter((t) => t.status === 'todo' && t.day < todayKey)
  const dueRoutines = data.routines.filter((r) => isRoutineDue(r, key) && r.state === 'active')
  const [sheet, setSheet] = useState<null | { mode: 'task'; rank: number } | { mode: 'mission' } | { mode: 'routine'; id: string }>(null)
  const [memo, setMemo] = useState('')
  const [taskTitle, setTaskTitle] = useState('')
  const [goalId, setGoalId] = useState('')
  const [missionTitle, setMissionTitle] = useState('')
  const [missionDomain, setMissionDomain] = useState<Domain>('career')
  const [amount, setAmount] = useState('')

  return (
    <div className="page">
      <div className="topbar">
        <PageTitle eyebrow="01  /  TODAY" title={format(day, 'M월 d일', { locale: ko })} />
        <button className="icon-btn" type="button" aria-label="설정" onClick={onOpenSettings}>
          ⚙
        </button>
      </div>
      <div className="row" style={{ marginBottom: 12 }}>
        <span className="muted">
          {week.key} · {weekdayLabel(day)}요일
        </span>
        <span style={{ flex: 1 }} />
        <button className="ghost" type="button" onClick={() => setOffset((v) => v - 1)}>
          전날
        </button>
        <button className="ghost" type="button" disabled={offset === 0} onClick={() => setOffset(0)}>
          오늘
        </button>
        <button className="ghost" type="button" onClick={() => setOffset((v) => v + 1)}>
          다음날
        </button>
      </div>

      {offset === 0 && overdue.length > 0 ? (
        <Card title={`남은 과제 ${overdue.length}개`}>
          {overdue.map((task) => (
            <div className="row" key={task.id}>
              <span style={{ flex: 1 }}>{task.title}</span>
              <button className="ghost" type="button" onClick={() => carryTask(task.id, todayKey)}>
                오늘로
              </button>
              <button className="ghost" type="button" onClick={() => updateTask(task.id, { status: 'deferred' })}>
                보류
              </button>
              <button className="danger" type="button" onClick={() => updateTask(task.id, { status: 'cancelled' })}>
                취소
              </button>
            </div>
          ))}
        </Card>
      ) : null}

      <div className="mission">
        <div className="muted" style={{ marginBottom: 8 }}>
          이번 주 미션
        </div>
        {missions.length === 0 ? (
          <button className="ghost" type="button" onClick={() => setSheet({ mode: 'mission' })}>
            이번 주 미션 정하기
          </button>
        ) : (
          missions.slice(0, 3).map((g) => (
            <div className="row" key={g.id}>
              <DomainDot domain={g.domain} />
              <strong>{g.title}</strong>
            </div>
          ))
        )}
      </div>

      <Card title="우선순위">
        {priorities.map((task, i) => (
          <div className="row" key={i}>
            <span className="muted" style={{ width: 24, fontWeight: 700, color: 'var(--pine)' }}>
              0{i + 1}
            </span>
            {task ? (
              <>
                <button
                  className={`check ${task.status === 'done' ? 'on' : ''}`}
                  type="button"
                  aria-label="완료"
                  onClick={() => toggleTask(task.id)}
                />
                <div style={{ flex: 1 }}>
                  <div style={{ textDecoration: task.status === 'done' ? 'line-through' : undefined }}>{task.title}</div>
                  {task.goalId ? (
                    <div className="muted">
                      {data.goals.find((g) => g.id === task.goalId)?.title ?? '연결된 목표'}
                    </div>
                  ) : (
                    <div className="muted">연결한 목표 없음</div>
                  )}
                </div>
              </>
            ) : (
              <button className="ghost" type="button" onClick={() => { setTaskTitle(''); setGoalId(''); setSheet({ mode: 'task', rank: i + 1 }) }}>
                우선순위 추가
              </button>
            )}
          </div>
        ))}
      </Card>

      {offset === 0 ? (
        <Card title="오늘의 루틴">
          {dueRoutines.length === 0 ? (
            <p className="empty">오늘 예정된 루틴이 없습니다. 루틴 탭에서 추가하세요.</p>
          ) : (
            dueRoutines.map((routine) => {
              const log = data.logs.find((l) => l.routineId === routine.id && l.day === key)
              return (
                <div className="row" key={routine.id}>
                  <button
                    className={`check ${log && (log.status === 'completed' || log.status === 'minimum') ? 'on' : ''}`}
                    type="button"
                    onClick={() => {
                      if (routine.requiresAmount) {
                        setAmount('')
                        setSheet({ mode: 'routine', id: routine.id })
                        return
                      }
                      setRoutineLog(routine.id, key, log ? null : 'completed')
                    }}
                  />
                  <div style={{ flex: 1 }}>
                    <div>{routine.name}</div>
                    <div className="muted">
                      {log ? LOG_LABEL[log.status] : `${routine.targetAmount}${routine.unit === 'minutes' ? '분' : '회'}`}
                    </div>
                  </div>
                  <button className="ghost" type="button" onClick={() => setSheet({ mode: 'routine', id: routine.id })}>
                    …
                  </button>
                </div>
              )
            })
          )}
        </Card>
      ) : null}

      <Card title="그 밖의 과제">
        {others.map((task) => (
          <div className="row" key={task.id}>
            <button
              className={`check ${task.status === 'done' ? 'on' : ''}`}
              type="button"
              onClick={() => toggleTask(task.id)}
            />
            <span style={{ flex: 1 }}>{task.title}</span>
          </div>
        ))}
        <button className="ghost" type="button" onClick={() => { setTaskTitle(''); setGoalId(''); setSheet({ mode: 'task', rank: 0 }) }}>
          과제 추가
        </button>
      </Card>

      {offset === 0 ? (
        <Card title="빠른 메모">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!memo.trim()) return
              addJournal({ body: memo.trim() })
              setMemo('')
            }}
          >
            <input className="field" value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="한 줄 메모" />
            <button className="primary" type="submit">
              저널에 저장
            </button>
          </form>
        </Card>
      ) : null}

      {offset <= 0 ? (
        <button className="primary" type="button" onClick={onOpenReview}>
          하루 마무리
        </button>
      ) : null}

      {sheet?.mode === 'task' ? (
        <Sheet title="과제 추가" onClose={() => setSheet(null)}>
          <input className="field" autoFocus value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="할 일" />
          <label className="muted">연결 목표</label>
          <select className="field" value={goalId} onChange={(e) => setGoalId(e.target.value)}>
            <option value="">없음</option>
            {missions.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
            {data.goals
              .filter((g) => !g.archived && !missions.some((m) => m.id === g.id))
              .slice(0, 20)
              .map((g) => (
                <option key={g.id} value={g.id}>
                  {g.level} · {g.title}
                </option>
              ))}
          </select>
          <div className="sheet-actions">
            <button className="ghost" type="button" onClick={() => setSheet(null)}>
              취소
            </button>
            <button
              className="primary"
              type="button"
              disabled={!taskTitle.trim()}
              onClick={() => {
                addTask({ title: taskTitle, day: key, priorityRank: sheet.rank, goalId: goalId || undefined })
                setSheet(null)
              }}
            >
              저장
            </button>
          </div>
        </Sheet>
      ) : null}

      {sheet?.mode === 'mission' ? (
        <Sheet title="이번 주 미션" onClose={() => setSheet(null)}>
          <input className="field" value={missionTitle} onChange={(e) => setMissionTitle(e.target.value)} placeholder="이번 주에 만들 결과" />
          <select className="field" value={missionDomain} onChange={(e) => setMissionDomain(e.target.value as Domain)}>
            {(Object.keys(DOMAIN_LABEL) as Domain[]).map((d) => (
              <option key={d} value={d}>
                {DOMAIN_LABEL[d]}
              </option>
            ))}
          </select>
          <button
            className="primary"
            type="button"
            disabled={!missionTitle.trim()}
            onClick={() => {
              addGoal({ title: missionTitle, domain: missionDomain, level: 'week', day })
              setSheet(null)
              setMissionTitle('')
            }}
          >
            저장
          </button>
        </Sheet>
      ) : null}

      {sheet?.mode === 'routine' ? (
        <Sheet title="루틴 기록" onClose={() => setSheet(null)}>
          {(['completed', 'minimum', 'skipped', 'rest'] as LogStatus[]).map((status) => (
            <button
              key={status}
              className="list-btn"
              type="button"
              onClick={() => {
                const routine = data.routines.find((r) => r.id === sheet.id)
                if (!routine) return
                if (routine.requiresAmount && (status === 'completed' || status === 'minimum')) {
                  const value = Number(amount)
                  if (!value) {
                    alert('실제 수면 시간(분)을 입력하세요.')
                    return
                  }
                  const auto = value >= routine.targetAmount ? 'completed' : 'minimum'
                  setRoutineLog(routine.id, key, auto, value)
                } else {
                  setRoutineLog(sheet.id, key, status)
                }
                setSheet(null)
              }}
            >
              {LOG_LABEL[status]}
            </button>
          ))}
          {data.routines.find((r) => r.id === sheet.id)?.requiresAmount ? (
            <input className="field" inputMode="numeric" placeholder="실제 시간(분)" value={amount} onChange={(e) => setAmount(e.target.value)} />
          ) : null}
          <button className="danger list-btn" type="button" onClick={() => { setRoutineLog(sheet.id, key, null); setSheet(null) }}>
            기록 취소
          </button>
        </Sheet>
      ) : null}
    </div>
  )
}
