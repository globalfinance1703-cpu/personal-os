import { useEffect, useState } from 'react'
import { useAppData } from './hooks'
import { TodayPage } from './pages/Today'
import { StrategyPage } from './pages/Strategy'
import { RoutinesPage } from './pages/Routines'
import { ReviewsPage } from './pages/Reviews'
import { JournalPage } from './pages/Journal'
import { SettingsPage } from './pages/Settings'

type Tab = 'today' | 'strategy' | 'routine' | 'review' | 'journal'

export default function App() {
  const data = useAppData()
  const [tab, setTab] = useState<Tab>('today')
  const [settings, setSettings] = useState(false)
  const [reviewToken, setReviewToken] = useState(0)

  useEffect(() => {
    const theme = data.settings.appearance
    if (theme === 'system') delete document.documentElement.dataset.theme
    else document.documentElement.dataset.theme = theme
  }, [data.settings.appearance])

  if (settings) return <SettingsPage onClose={() => setSettings(false)} />

  return (
    <div className="app">
      {tab === 'today' ? (
        <TodayPage
          onOpenSettings={() => setSettings(true)}
          onOpenReview={() => {
            setTab('review')
            setReviewToken((n) => n + 1)
          }}
        />
      ) : null}
      {tab === 'strategy' ? <StrategyPage /> : null}
      {tab === 'routine' ? <RoutinesPage /> : null}
      {tab === 'review' ? <ReviewsPage openDailyToken={reviewToken} /> : null}
      {tab === 'journal' ? <JournalPage /> : null}

      <nav className="tabbar" aria-label="주요 메뉴">
        {(
          [
            ['today', '오늘', '☀'],
            ['strategy', '전략', '◎'],
            ['routine', '루틴', '↻'],
            ['review', '리뷰', '▤'],
            ['journal', '저널', '✎'],
          ] as const
        ).map(([id, label, icon]) => (
          <button key={id} type="button" className={tab === id ? 'active' : ''} onClick={() => setTab(id)}>
            <span aria-hidden>{icon}</span>
            {label}
          </button>
        ))}
      </nav>
    </div>
  )
}
