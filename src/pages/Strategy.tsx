import { useState } from 'react'
import { useAppData } from '../hooks'
import { addGoal, archiveGoal, goalProgress, updateGoal } from '../lib/store'
import { Card, DomainDot, PageTitle, ProgressBar, Sheet } from '../components/ui'
import { DOMAIN_LABEL, DOMAINS, LEVEL_LABEL, OUTCOME_LABEL, type Domain, type GoalLevel, type OutcomeStatus } from '../lib/types'

const LEVELS: GoalLevel[] = ['vision', 'annual', 'quarter', 'month', 'week']

export function StrategyPage() {
  const data = useAppData()
  const [adding, setAdding] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [domain, setDomain] = useState<Domain>('career')
  const [level, setLevel] = useState<GoalLevel>('annual')
  const [parentId, setParentId] = useState('')
  const goals = data.goals.filter((g) => !g.archived && (data.settings.quarters || g.level !== 'quarter'))
  const selectedGoal = goals.find((g) => g.id === selected) ?? data.goals.find((g) => g.id === selected)

  return (
    <div className="page">
      <div className="topbar">
        <PageTitle eyebrow="02  /  STRATEGY" title="전략" />
        <button className="icon-btn" type="button" onClick={() => setAdding(true)}>
          +
        </button>
      </div>
      {goals.length === 0 ? (
        <Card>
          <p className="empty">어떤 변화를 만들고 싶나요?</p>
          <button className="ghost" type="button" onClick={() => setAdding(true)}>
            목표 추가
          </button>
        </Card>
      ) : (
        DOMAINS.map((d) => {
          const items = goals.filter((g) => g.domain === d)
          if (!items.length) return null
          return (
            <Card key={d} title={DOMAIN_LABEL[d]}>
              {items
                .slice()
                .sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level))
                .map((goal) => {
                  const progress = goalProgress(goal)
                  return (
                    <button className="list-btn" type="button" key={goal.id} onClick={() => setSelected(goal.id)}>
                      <div className="row">
                        <DomainDot domain={goal.domain} />
                        <div style={{ flex: 1, textAlign: 'left' }}>
                          <div className="muted">
                            {LEVEL_LABEL[goal.level]}
                            {goal.level !== 'vision' ? ` · ${goal.periodKey}` : ''} · 성과 {OUTCOME_LABEL[goal.outcome]}
                          </div>
                          <strong>{goal.title}</strong>
                          {progress == null ? (
                            <div className="muted">실행 항목 없음</div>
                          ) : (
                            <>
                              <div className="muted">실행 {Math.round(progress * 100)}%</div>
                              <ProgressBar value={progress} />
                            </>
                          )}
                        </div>
                      </div>
                    </button>
                  )
                })}
            </Card>
          )
        })
      )}

      {adding ? (
        <Sheet title="목표 추가" onClose={() => setAdding(false)}>
          <input className="field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="제목" />
          <select className="field" value={domain} onChange={(e) => setDomain(e.target.value as Domain)}>
            {DOMAINS.map((d) => (
              <option key={d} value={d}>
                {DOMAIN_LABEL[d]}
              </option>
            ))}
          </select>
          <select className="field" value={level} onChange={(e) => setLevel(e.target.value as GoalLevel)}>
            {LEVELS.filter((l) => data.settings.quarters || l !== 'quarter').map((l) => (
              <option key={l} value={l}>
                {LEVEL_LABEL[l]}
              </option>
            ))}
          </select>
          <select className="field" value={parentId} onChange={(e) => setParentId(e.target.value)}>
            <option value="">상위 목표 없음</option>
            {goals
              .filter((g) => LEVELS.indexOf(g.level) < LEVELS.indexOf(level))
              .map((g) => (
                <option key={g.id} value={g.id}>
                  {LEVEL_LABEL[g.level]} · {g.title}
                </option>
              ))}
          </select>
          <button
            className="primary"
            type="button"
            disabled={!title.trim()}
            onClick={() => {
              addGoal({ title, domain, level, parentId: parentId || undefined })
              setTitle('')
              setAdding(false)
            }}
          >
            저장
          </button>
        </Sheet>
      ) : null}

      {selectedGoal ? (
        <Sheet title={selectedGoal.title} onClose={() => setSelected(null)}>
          <p className="muted">
            {LEVEL_LABEL[selectedGoal.level]} · {DOMAIN_LABEL[selectedGoal.domain]}
            {selectedGoal.level !== 'vision' ? ` · ${selectedGoal.periodKey}` : ''}
          </p>
          <label className="muted">성과 상태</label>
          <select
            className="field"
            value={selectedGoal.outcome}
            onChange={(e) => {
              const outcome = e.target.value as OutcomeStatus
              const needs = outcome === 'adjusted' || outcome === 'dropped'
              const note = needs ? prompt('조정·중단 사유') ?? '' : selectedGoal.outcomeNote
              if (needs && !note.trim()) return
              updateGoal(selectedGoal.id, { outcome, outcomeNote: note })
            }}
          >
            {(Object.keys(OUTCOME_LABEL) as OutcomeStatus[]).map((o) => (
              <option key={o} value={o}>
                {OUTCOME_LABEL[o]}
              </option>
            ))}
          </select>
          {selectedGoal.outcomeNote ? <p>{selectedGoal.outcomeNote}</p> : null}
          <div className="sheet-actions">
            <button
              className="ghost"
              type="button"
              onClick={() => {
                archiveGoal(selectedGoal.id)
                setSelected(null)
              }}
            >
              보관
            </button>
            <button className="primary" type="button" onClick={() => setSelected(null)}>
              닫기
            </button>
          </div>
        </Sheet>
      ) : null}
    </div>
  )
}
