import { useMemo, useState } from 'react'
import { useAppData } from '../hooks'
import { addJournal, addTask, deleteJournal, updateJournal } from '../lib/store'
import { Card, PageTitle, Sheet } from '../components/ui'
import { DOMAIN_LABEL, KIND_LABEL, type Domain, type JournalKind } from '../lib/types'
import { dayKey } from '../lib/periods'

export function JournalPage() {
  const data = useAppData()
  const [q, setQ] = useState('')
  const [adding, setAdding] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [kind, setKind] = useState<JournalKind>('memo')
  const [domain, setDomain] = useState<Domain | ''>('')

  const entries = useMemo(() => {
    const term = q.trim().toLowerCase()
    return data.journals.filter((j) => {
      if (!term) return true
      return [j.title, j.body, j.tags].join(' ').toLowerCase().includes(term)
    })
  }, [data.journals, q])

  const current = data.journals.find((j) => j.id === selected)

  return (
    <div className="page">
      <div className="topbar">
        <PageTitle eyebrow="05  /  JOURNAL" title="저널" />
        <button className="icon-btn" type="button" onClick={() => { setTitle(''); setBody(''); setKind('memo'); setDomain(''); setAdding(true) }}>
          +
        </button>
      </div>
      <input className="field" value={q} onChange={(e) => setQ(e.target.value)} placeholder="제목, 본문, 태그 검색" />
      {entries.length === 0 ? (
        <Card>
          <p className="empty">기억하고 싶은 순간을 남겨 보세요.</p>
        </Card>
      ) : (
        entries.map((entry) => (
          <button className="card" style={{ width: '100%', textAlign: 'left' }} type="button" key={entry.id} onClick={() => setSelected(entry.id)}>
            <div className="muted">
              {KIND_LABEL[entry.kind]}
              {entry.domain ? ` · ${DOMAIN_LABEL[entry.domain]}` : ''} · {entry.entryDate.slice(0, 10)}
            </div>
            <strong>{entry.title || entry.body.slice(0, 40)}</strong>
            {entry.body ? <p className="muted">{entry.body.slice(0, 80)}</p> : null}
          </button>
        ))
      )}

      {adding ? (
        <Sheet title="기록 추가" onClose={() => setAdding(false)}>
          <input className="field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="제목 (선택)" />
          <textarea className="field" rows={6} value={body} onChange={(e) => setBody(e.target.value)} placeholder="내용" />
          <select className="field" value={kind} onChange={(e) => setKind(e.target.value as JournalKind)}>
            {(Object.keys(KIND_LABEL) as JournalKind[]).map((k) => (
              <option key={k} value={k}>
                {KIND_LABEL[k]}
              </option>
            ))}
          </select>
          <select className="field" value={domain} onChange={(e) => setDomain(e.target.value as Domain | '')}>
            <option value="">영역 없음</option>
            {(Object.keys(DOMAIN_LABEL) as Domain[]).map((d) => (
              <option key={d} value={d}>
                {DOMAIN_LABEL[d]}
              </option>
            ))}
          </select>
          <button
            className="primary"
            type="button"
            disabled={!title.trim() && !body.trim()}
            onClick={() => {
              addJournal({ title, body, kind, domain: domain || undefined })
              setAdding(false)
            }}
          >
            저장
          </button>
        </Sheet>
      ) : null}

      {current ? (
        <Sheet title="기록" onClose={() => setSelected(null)}>
          <div className="muted">
            {KIND_LABEL[current.kind]} · {current.entryDate.slice(0, 10)}
          </div>
          <h2>{current.title || '제목 없음'}</h2>
          <p style={{ whiteSpace: 'pre-wrap' }}>{current.body}</p>
          <div className="sheet-actions">
            <button
              className="ghost"
              type="button"
              onClick={() => {
                addTask({ title: current.title || current.body.slice(0, 40), day: dayKey(new Date()), goalId: current.goalId })
                alert('오늘 과제로 추가했습니다.')
              }}
            >
              오늘 과제로
            </button>
            <button
              className="danger"
              type="button"
              onClick={() => {
                if (confirm('이 기록을 삭제할까요?')) {
                  deleteJournal(current.id)
                  setSelected(null)
                }
              }}
            >
              삭제
            </button>
          </div>
          <textarea
            className="field"
            rows={4}
            value={current.body}
            onChange={(e) => updateJournal(current.id, { body: e.target.value })}
          />
        </Sheet>
      ) : null}
    </div>
  )
}
