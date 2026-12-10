import { useState } from 'react'
import { useLang } from './i18n.jsx'
import { downloadBackup, restoreBackup, lastBackupDate } from './backup.js'

export default function Backup() {
  const { t } = useLang()
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState(false)
  const [busy, setBusy] = useState(false)
  const [last, setLast] = useState(() => lastBackupDate())

  const save = async () => {
    setBusy(true)
    setErr(false)
    try {
      const n = await downloadBackup()
      setLast(lastBackupDate())
      setMsg(t('bkSaved') + (n ? ' ' + t('bkPhotos') + ': ' + n : ''))
    } catch (e) {
      setErr(true)
      setMsg(t('bkFail'))
    }
    setBusy(false)
  }

  const load = async (ev) => {
    const file = ev.target.files && ev.target.files[0]
    ev.target.value = ''
    if (!file) return
    if (!window.confirm(t('bkConfirm'))) return
    setBusy(true)
    setErr(false)
    try {
      await restoreBackup(file)
      setMsg(t('bkRestored'))
      setTimeout(() => window.location.reload(), 800)
    } catch (e) {
      setErr(true)
      setMsg(t('bkBadFile'))
    }
    setBusy(false)
  }

  return (
    <div className="fade">
      <h2 className="section-title">{t('bkTitle')}</h2>
      <div className="card" style={{ padding: 14 }}>
        <p className="hint" style={{ margin: '0 0 12px' }}>{t('bkText')}</p>
        <div className="notif-btns">
          <button className="btn primary" disabled={busy} onClick={save}>
            ⬇ {t('bkSave')}
          </button>
          <label className={'btn ghost photo-add' + (busy ? ' busy' : '')} style={{ marginTop: 0 }}>
            ⬆ {t('bkLoad')}
            <input type="file" accept="application/json,.json" onChange={load} disabled={busy} hidden />
          </label>
        </div>
        <p className="hint" style={{ margin: '10px 0 0' }}>
          {last ? t('bkLast') + ': ' + last : t('bkNever')}
        </p>
        {msg && <div className={err ? 'form-err' : 'hint'} style={{ marginTop: 6 }}>{msg}</div>}
      </div>
    </div>
  )
}
