import { useRef } from 'react'
import { useAppData } from '../hooks'
import { emptyData, type AppData } from '../lib/types'
import { exportJson, replaceAll, updateSettings } from '../lib/store'
import { Card, PageTitle } from '../components/ui'

export function SettingsPage({ onClose }: { onClose: () => void }) {
  const data = useAppData()
  const fileRef = useRef<HTMLInputElement>(null)

  return (
    <div className="page">
      <div className="topbar">
        <PageTitle eyebrow="SETTINGS" title="설정" />
        <button className="ghost" type="button" onClick={onClose}>
          완료
        </button>
      </div>

      <Card title="기본 설정">
        <label className="row">
          <span style={{ flex: 1 }}>분기 목표 사용</span>
          <input
            type="checkbox"
            checked={data.settings.quarters}
            onChange={(e) => updateSettings({ quarters: e.target.checked })}
          />
        </label>
        <label className="muted">화면 모드</label>
        <select
          className="field"
          value={data.settings.appearance}
          onChange={(e) => updateSettings({ appearance: e.target.value as AppData['settings']['appearance'] })}
        >
          <option value="system">시스템 설정</option>
          <option value="light">라이트</option>
          <option value="dark">다크</option>
        </select>
      </Card>

      <Card title="데이터 백업">
        <p className="empty">기록은 이 iPhone(Safari)에만 저장됩니다. 기기 변경·캐시 삭제 전에 백업하세요.</p>
        <button
          className="primary"
          type="button"
          style={{ marginBottom: 8 }}
          onClick={() => {
            const blob = new Blob([exportJson()], { type: 'application/json' })
            const url = URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url
            a.download = `personal-os-export-${new Date().toISOString().slice(0, 10)}.json`
            a.click()
            URL.revokeObjectURL(url)
          }}
        >
          JSON 백업 내보내기
        </button>
        <button className="ghost" type="button" onClick={() => fileRef.current?.click()}>
          백업 가져오기 (전체 교체)
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={async (e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (!file) return
            try {
              const parsed = JSON.parse(await file.text()) as AppData
              if (parsed.version !== 1) throw new Error('지원하지 않는 백업 버전입니다.')
              const count = `목표 ${parsed.goals?.length ?? 0}, 과제 ${parsed.tasks?.length ?? 0}, 루틴 ${parsed.routines?.length ?? 0}`
              if (!confirm(`모든 기록을 교체할까요?\n${count}\n현재 기록은 삭제됩니다.`)) return
              replaceAll({ ...emptyData(), ...parsed, settings: { ...emptyData().settings, ...parsed.settings } })
              alert('복원했습니다.')
            } catch (err) {
              alert(err instanceof Error ? err.message : '백업 파일을 읽을 수 없습니다.')
            }
          }}
        />
      </Card>

      <Card title="홈 화면에 추가">
        <ol className="empty" style={{ paddingLeft: 18, margin: 0 }}>
          <li>Safari로 이 페이지를 엽니다.</li>
          <li>하단 공유 버튼을 누릅니다.</li>
          <li>홈 화면에 추가를 선택합니다.</li>
        </ol>
      </Card>

      <Card>
        <div className="muted">PERSONAL OS · 웹 1.0 · Mac 없이 iPhone에서 사용</div>
      </Card>
    </div>
  )
}
