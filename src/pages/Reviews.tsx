import { useEffect, useState } from 'react'
import { useAppData } from '../hooks'
import {
  completeReview,
  convertAdjustment,
  goalProgress,
  periodGoals,
  setGoalOutcome,
  updateReview,
  upsertReview,
} from '../lib/store'
import { Card, DomainDot, PageTitle, Sheet } from '../components/ui'
import {
  DOMAIN_LABEL,
  DOMAINS,
  OUTCOME_LABEL,
  REVIEW_LABEL,
  type Domain,
  type OutcomeStatus,
  type ReviewType,
} from '../lib/types'
import { periodForLevel } from '../lib/periods'

const QUESTIONS: Record<ReviewType, { key: string; label: string }[]> = {
  daily: [{ key: 'daily.deviation', label: '계획과 달라진 것은 무엇인가요?' }],
  weekly: [
    { key: 'weekly.deviation', label: '계획과 결과에 어떤 차이가 있었나요?' },
    { key: 'weekly.cause', label: '그 차이는 어디에서 왔나요?' },
  ],
  monthly: [
    { key: 'monthly.progress', label: '측정할 수 있는 진전은 무엇인가요?' },
    { key: 'monthly.relationship.check', label: '중요한 사람들에게 충분한 시간과 관심을 기울였나요?' },
  ],
  annual: [
    { key: 'annual.skills', label: '어떤 역량이 발전했나요?' },
    { key: 'annual.assumptions', label: '다시 생각해 볼 가정은 무엇인가요?' },
  ],
}

function findCurrent(type: ReviewType, reviews: ReturnType<typeof useAppData>['reviews']) {
  const key = periodForLevel(
    type === 'daily' ? 'daily' : type === 'weekly' ? 'week' : type === 'monthly' ? 'month' : 'annual',
    new Date(),
  ).key
  return reviews.find((r) => r.type === type && r.periodKey === key)
}

export function ReviewsPage({ openDailyToken = 0 }: { openDailyToken?: number }) {
  const data = useAppData()
  const [openId, setOpenId] = useState<string | null>(null)
  const [draftText, setDraftText] = useState('')
  const [domain, setDomain] = useState<Domain>('career')

  useEffect(() => {
    if (!openDailyToken) return
    setOpenId(upsertReview('daily', new Date()).id)
  }, [openDailyToken])

  const active = openId ? data.reviews.find((r) => r.id === openId) : null
  const goals = active ? periodGoals(active.type, active.periodKey) : []

  return (
    <div className="page">
      <PageTitle eyebrow="04  /  REVIEW" title="리뷰" />
      <Card title="이번 기간">
        {(Object.keys(REVIEW_LABEL) as ReviewType[]).map((t) => {
          const row = findCurrent(t, data.reviews)
          return (
            <button
              className="list-btn"
              type="button"
              key={t}
              onClick={() => setOpenId(upsertReview(t, new Date()).id)}
            >
              <div className="row">
                <div style={{ flex: 1, textAlign: 'left' }}>
                  <strong>{REVIEW_LABEL[t]}</strong>
                  <div className="muted">
                    {row?.periodKey ??
                      periodForLevel(
                        t === 'daily' ? 'daily' : t === 'weekly' ? 'week' : t === 'monthly' ? 'month' : 'annual',
                        new Date(),
                      ).key}
                  </div>
                </div>
                <span className="muted">{row?.completed ? '완료' : row ? '이어서 쓰기' : '시작하기'}</span>
              </div>
            </button>
          )
        })}
      </Card>

      <Card title="리뷰 기록">
        {data.reviews.filter((r) => r.completed).length === 0 ? (
          <p className="empty">첫 리뷰를 시작하면 여기에 기록이 남아요.</p>
        ) : (
          data.reviews
            .filter((r) => r.completed)
            .slice(0, 12)
            .map((r) => (
              <button className="list-btn" type="button" key={r.id} onClick={() => setOpenId(r.id)}>
                {REVIEW_LABEL[r.type]} · {r.periodKey}
              </button>
            ))
        )}
      </Card>

      {active ? (
        <Sheet title={`${REVIEW_LABEL[active.type]} 리뷰`} onClose={() => setOpenId(null)}>
          <p className="muted">
            {active.periodKey} · {active.completed ? '완료' : '자동 저장'}
          </p>
          <Card title="계획과 결과">
            {(() => {
              const tasks = data.tasks.filter(
                (t) =>
                  t.day >= active.start &&
                  t.day < active.end &&
                  t.status !== 'cancelled' &&
                  t.status !== 'deferred',
              )
              return (
                <p className="muted">
                  과제 {tasks.filter((t) => t.status === 'done').length} / {tasks.length}
                </p>
              )
            })()}
          </Card>

          {goals.map((goal) => {
            const progress = goalProgress(goal)
            const outcome = active.goalOutcomes[goal.id]
            return (
              <Card key={goal.id}>
                <div className="row">
                  <DomainDot domain={goal.domain} />
                  <strong>{goal.title}</strong>
                </div>
                <p className="muted">실행 {progress == null ? '항목 없음' : `${Math.round(progress * 100)}%`}</p>
                {!active.completed ? (
                  <select
                    className="field"
                    value={outcome?.outcome ?? ''}
                    onChange={(e) => {
                      const value = e.target.value as OutcomeStatus
                      if (!value) return
                      const needs = value === 'adjusted' || value === 'dropped'
                      const note = needs ? prompt('사유') ?? '' : outcome?.note ?? ''
                      if (needs && !note.trim()) return
                      setGoalOutcome(active.id, goal.id, value, note)
                    }}
                  >
                    <option value="">성과 선택</option>
                    {(Object.keys(OUTCOME_LABEL) as OutcomeStatus[]).map((o) => (
                      <option key={o} value={o}>
                        {OUTCOME_LABEL[o]}
                      </option>
                    ))}
                  </select>
                ) : (
                  <p>성과 · {OUTCOME_LABEL[outcome?.outcome ?? goal.outcome]}</p>
                )}
              </Card>
            )
          })}

          <Card title="돌아보기">
            {QUESTIONS[active.type].map((q) => (
              <div key={q.key}>
                <div className="muted">{q.label}</div>
                {active.completed ? (
                  <p>{active.answers[q.key] || '기록 없음'}</p>
                ) : (
                  <textarea
                    className="field"
                    rows={3}
                    value={active.answers[q.key] ?? ''}
                    onChange={(e) =>
                      updateReview(active.id, { answers: { ...active.answers, [q.key]: e.target.value } })
                    }
                  />
                )}
              </div>
            ))}
          </Card>

          <Card title="다음 계획">
            {active.adjustments.map((item) => (
              <div key={item.id} style={{ marginBottom: 12 }}>
                {active.completed || item.convertedId ? (
                  <p>{item.text}</p>
                ) : (
                  <input
                    className="field"
                    value={item.text}
                    onChange={(e) =>
                      updateReview(active.id, {
                        adjustments: active.adjustments.map((a) =>
                          a.id === item.id ? { ...a, text: e.target.value } : a,
                        ),
                      })
                    }
                  />
                )}
                {item.convertedId ? (
                  <span className="chip">전환 완료</span>
                ) : (
                  <>
                    {active.type !== 'daily' ? (
                      <select className="field" value={domain} onChange={(e) => setDomain(e.target.value as Domain)}>
                        {DOMAINS.map((d) => (
                          <option key={d} value={d}>
                            {DOMAIN_LABEL[d]}
                          </option>
                        ))}
                      </select>
                    ) : null}
                    <button
                      className="ghost"
                      type="button"
                      disabled={!item.text.trim()}
                      onClick={() => convertAdjustment(active.id, item.id, domain)}
                    >
                      {active.type === 'daily' ? '내일 과제로 전환' : '다음 기간 목표로 전환'}
                    </button>
                  </>
                )}
              </div>
            ))}
            {!active.completed ? (
              <div className="stack">
                <input
                  className="field"
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  placeholder="바꿔 볼 한 가지"
                />
                <button
                  className="ghost"
                  type="button"
                  disabled={!draftText.trim()}
                  onClick={() => {
                    updateReview(active.id, {
                      adjustments: [...active.adjustments, { id: crypto.randomUUID(), text: draftText.trim() }],
                    })
                    setDraftText('')
                  }}
                >
                  조정 항목 추가
                </button>
              </div>
            ) : null}
          </Card>

          {!active.completed ? (
            <button
              className="primary"
              type="button"
              onClick={() => {
                const missing = goals.some((g) => !active.goalOutcomes[g.id])
                if (missing) {
                  alert('기간 목표의 성과를 먼저 선택하세요.')
                  return
                }
                completeReview(active.id)
                setOpenId(null)
              }}
            >
              리뷰 완료
            </button>
          ) : null}
        </Sheet>
      ) : null}
    </div>
  )
}
