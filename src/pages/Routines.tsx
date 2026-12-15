import { useState } from 'react'
import { useAppData } from '../hooks'
import { ROUTINE_TEMPLATES, addRoutine, updateRoutine } from '../lib/store'
import { Card, DomainDot, PageTitle, Sheet } from '../components/ui'
import { DOMAIN_LABEL, DOMAINS } from '../lib/types'

export function RoutinesPage() {
  const data = useAppData()
  const [open, setOpen] = useState(false)
  const active = data.routines.filter((r) => r.state !== 'archived')

  return (
    <div className="page">
      <div className="topbar">
        <PageTitle eyebrow="03  /  ROUTINE" title="루틴" />
        <button className="icon-btn" type="button" onClick={() => setOpen(true)}>
          +
        </button>
      </div>
      {active.length === 0 ? (
        <Card>
          <p className="empty">작게 시작할 반복 행동을 정해 보세요.</p>
          <button className="ghost" type="button" onClick={() => setOpen(true)}>
            기본 루틴에서 선택
          </button>
        </Card>
      ) : (
        DOMAINS.map((domain) => {
          const items = active.filter((r) => r.domain === domain)
          if (!items.length) return null
          return (
            <Card key={domain} title={DOMAIN_LABEL[domain]}>
              {items.map((routine) => (
                <div className="list-btn" key={routine.id}>
                  <div className="row">
                    <DomainDot domain={routine.domain} />
                    <div style={{ flex: 1 }}>
                      <strong>{routine.name}</strong>
                      <div className="muted">
                        {routine.frequency === 'daily'
                          ? '매일'
                          : routine.frequency === 'weekdays'
                            ? '요일 지정'
                            : `주 ${routine.timesPerWeek}회`}{' '}
                        · {routine.targetAmount}
                        {routine.unit === 'minutes' ? '분' : '회'}
                        {routine.state === 'paused' ? ' · 일시 중지' : ''}
                      </div>
                    </div>
                    <button
                      className="ghost"
                      type="button"
                      onClick={() => updateRoutine(routine.id, { state: routine.state === 'paused' ? 'active' : 'paused' })}
                    >
                      {routine.state === 'paused' ? '재개' : '중지'}
                    </button>
                  </div>
                </div>
              ))}
            </Card>
          )
        })
      )}

      {open ? (
        <Sheet title="기본 루틴 추가" onClose={() => setOpen(false)}>
          {ROUTINE_TEMPLATES.map((template) => (
            <button
              className="list-btn"
              type="button"
              key={template.name}
              onClick={() => {
                if (data.routines.some((r) => r.name === template.name && r.state !== 'archived')) {
                  alert('이미 같은 이름 루틴이 있습니다.')
                  return
                }
                addRoutine(template)
                setOpen(false)
              }}
            >
              <div className="row">
                <DomainDot domain={template.domain} />
                <div>
                  <strong>{template.name}</strong>
                  <div className="muted">
                    목표 {template.targetAmount}
                    {template.unit === 'minutes' ? '분' : '회'} · 최소 {template.minimumLabel || template.minimumAmount}
                  </div>
                </div>
              </div>
            </button>
          ))}
        </Sheet>
      ) : null}
    </div>
  )
}
