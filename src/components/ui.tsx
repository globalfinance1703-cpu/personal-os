import type { ReactNode } from 'react'
import { DOMAIN_LABEL, type Domain } from '../lib/types'

export function PageTitle({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <>
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
    </>
  )
}

export function Card({ children, title }: { children: ReactNode; title?: string }) {
  return (
    <section className="card">
      {title ? <h2>{title}</h2> : null}
      {children}
    </section>
  )
}

export function DomainDot({ domain }: { domain: Domain }) {
  return <span className={`dot ${domain}`} title={DOMAIN_LABEL[domain]} />
}

export function Sheet({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: ReactNode
}) {
  return (
    <div className="sheet" onClick={onClose}>
      <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
        <div className="topbar">
          <strong>{title}</strong>
          <button className="ghost" type="button" onClick={onClose}>
            닫기
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function ProgressBar({ value }: { value: number }) {
  return (
    <div className="progress" aria-hidden>
      <span style={{ width: `${Math.round(value * 100)}%` }} />
    </div>
  )
}
