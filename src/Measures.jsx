import { useState, useEffect } from 'react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { useLang } from './i18n.jsx'
import { dateKey } from './history.js'
import {
  loadMeasures,
  addMeasure,
  deleteMeasure,
  loadHeight,
  saveHeight,
  daysSinceLast,
} from './measures.js'
import { addPhoto, listPhotos, deletePhoto, resizeImage } from './photos.js'

const METRICS = ['weight', 'waist', 'chest', 'hips', 'biceps']
const fmtDate = (k) => k.split('-').reverse().slice(0, 2).join('.')
const fmtFull = (k) => k.split('-').reverse().join('.')
const num = (s) => {
  const v = parseFloat(String(s).replace(',', '.'))
  return isNaN(v) || v <= 0 ? null : v
}

const tooltipStyle = {
  contentStyle: {
    background: '#1a1a20',
    border: '1px solid #26262e',
    borderRadius: 10,
    color: '#f2f2f5',
    fontSize: 13,
  },
  labelStyle: { color: '#8a8a96' },
  itemStyle: { color: '#c6ff3d' },
}

function Field({ label, value, onChange }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        type="text"
        inputMode="decimal"
        placeholder="0"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  )
}

export default function Measures() {
  const { t } = useLang()

  const [list, setList] = useState(() => loadMeasures())
  const [form, setForm] = useState(() => {
    const h = loadHeight()
    return { weight: '', height: h ? String(h) : '', chest: '', waist: '', hips: '', biceps: '' }
  })
  const [needWeight, setNeedWeight] = useState(false)
  const [metric, setMetric] = useState('weight')

  const [photos, setPhotos] = useState([])
  const [urls, setUrls] = useState({})
  const [busy, setBusy] = useState(false)
  const [photoErr, setPhotoErr] = useState(false)
  const [cmp, setCmp] = useState({ before: null, after: null })
  const [pos, setPos] = useState(50)

  useEffect(() => {
    listPhotos()
      .then(setPhotos)
      .catch(() => {})
  }, [])

  useEffect(() => {
    const map = {}
    photos.forEach((p) => {
      map[p.id] = URL.createObjectURL(p.blob)
    })
    setUrls(map)
    return () => Object.values(map).forEach((u) => URL.revokeObjectURL(u))
  }, [photos])

  const setF = (key) => (v) => setForm((f) => ({ ...f, [key]: v }))

  const save = () => {
    const weight = num(form.weight)
    if (!weight) {
      setNeedWeight(true)
      return
    }
    setNeedWeight(false)
    const h = num(form.height)
    if (h) saveHeight(h)
    const entry = {
      id: Date.now(),
      dateKey: dateKey(),
      weight,
      chest: num(form.chest),
      waist: num(form.waist),
      hips: num(form.hips),
      biceps: num(form.biceps),
    }
    setList(addMeasure(entry))
    setForm((f) => ({ ...f, weight: '', chest: '', waist: '', hips: '', biceps: '' }))
  }

  const remove = (id) => {
    if (window.confirm(t('mConfirmDelete'))) setList(deleteMeasure(id))
  }

  const onFile = async (ev) => {
    const file = ev.target.files && ev.target.files[0]
    ev.target.value = ''
    if (!file) return
    setBusy(true)
    setPhotoErr(false)
    try {
      const blob = await resizeImage(file)
      await addPhoto(blob, dateKey())
      setPhotos(await listPhotos())
    } catch (e) {
      setPhotoErr(true)
    }
    setBusy(false)
  }

  const removePhoto = async (id) => {
    if (!window.confirm(t('mConfirmDelete'))) return
    await deletePhoto(id)
    setPhotos(await listPhotos())
  }

  // Напоминание раз в 7 дней
  const days = daysSinceLast(list)
  let remindText
  let due = false
  if (days === null) {
    remindText = t('mRemindNone')
    due = true
  } else if (days >= 7) {
    remindText = t('mRemindDue') + ' ' + days
    due = true
  } else {
    remindText = t('mRemindOk') + ' ' + (7 - days)
  }

  // ИМТ по последнему замеру и росту
  const h = num(form.height)
  const latest = list[0]
  const bmi = latest && h ? (latest.weight / Math.pow(h / 100, 2)).toFixed(1) : null

  // График
  const available = METRICS.filter((m) => list.some((x) => x[m]))
  const current = available.includes(metric) ? metric : available[0]
  const chartData = current
    ? list
        .filter((x) => x[current])
        .slice()
        .reverse()
        .map((x) => ({ label: fmtDate(x.dateKey), v: x[current] }))
    : []

  // Сравнение фото
  const oldest = photos.length ? photos[photos.length - 1].id : null
  const newest = photos.length ? photos[0].id : null
  const has = (id) => photos.some((p) => p.id === id)
  const beforeId = has(cmp.before) ? cmp.before : oldest
  const afterId = has(cmp.after) ? cmp.after : newest

  return (
    <div className="fade">
      <div className={'remind' + (due ? ' due' : '')}>
        <span className="remind-ico">{due ? '⏰' : '✅'}</span>
        <span>{remindText}</span>
      </div>

      <h2 className="section-title">{t('mNew')}</h2>
      <div className="card form-card">
        <div className="form-grid">
          <Field label={t('mWeight')} value={form.weight} onChange={setF('weight')} />
          <Field label={t('mHeight')} value={form.height} onChange={setF('height')} />
        </div>
        {needWeight && <div className="form-err">{t('mNeedWeight')}</div>}
        <div className="form-sub">{t('mOptional')}</div>
        <div className="form-grid">
          <Field label={t('mChest')} value={form.chest} onChange={setF('chest')} />
          <Field label={t('mWaist')} value={form.waist} onChange={setF('waist')} />
          <Field label={t('mHips')} value={form.hips} onChange={setF('hips')} />
          <Field label={t('mBiceps')} value={form.biceps} onChange={setF('biceps')} />
        </div>
        <button className="btn primary wide" onClick={save}>
          {t('mSave')}
        </button>
      </div>

      {bmi && (
        <p className="hint" style={{ marginTop: 10 }}>
          {t('mBmi')}: <b>{bmi}</b>
        </p>
      )}

      {available.length > 0 && (
        <>
          <h2 className="section-title" style={{ marginTop: 24 }}>
            {t('mChart')}
          </h2>
          <div className="exchips">
            {available.map((m) => (
              <button
                key={m}
                className={'exchip' + (m === current ? ' active' : '')}
                onClick={() => setMetric(m)}
              >
                {t('metric_' + m)}
              </button>
            ))}
          </div>
          <div className="chart-card" style={{ marginTop: 10 }}>
            <ResponsiveContainer width="100%" height={190}>
              <LineChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid stroke="#26262e" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: '#8a8a96', fontSize: 11 }} stroke="#26262e" />
                <YAxis
                  tick={{ fill: '#8a8a96', fontSize: 11 }}
                  stroke="#26262e"
                  domain={['dataMin - 2', 'dataMax + 2']}
                  allowDecimals={false}
                />
                <Tooltip {...tooltipStyle} />
                <Line
                  type="monotone"
                  dataKey="v"
                  name={t('metric_' + current)}
                  stroke="#c6ff3d"
                  strokeWidth={3}
                  dot={{ r: 4, fill: '#c6ff3d', strokeWidth: 0 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      )}

      {list.length > 0 && (
        <>
          <h2 className="section-title" style={{ marginTop: 24 }}>
            {t('mHistory')}
          </h2>
          {list.map((m) => {
            const others = ['chest', 'waist', 'hips', 'biceps']
              .filter((k) => m[k])
              .map((k) => t('metric_' + k) + ' ' + m[k])
              .join(' · ')
            return (
              <div key={m.id} className="list-row static">
                <span className="list-day">{fmtDate(m.dateKey)}</span>
                <span className="list-main">
                  <span className="list-title">
                    {m.weight} {t('kg')}
                  </span>
                  {others && <span className="list-sub">{others}</span>}
                </span>
                <button className="x-btn" onClick={() => remove(m.id)} aria-label={t('mDelete')}>
                  ✕
                </button>
              </div>
            )
          })}
        </>
      )}

      <h2 className="section-title" style={{ marginTop: 28 }}>
        {t('mPhotos')}
      </h2>
      <label className={'btn ghost wide photo-add' + (busy ? ' busy' : '')} style={{ marginTop: 0 }}>
        {busy ? '…' : '📷 ' + t('mAddPhoto')}
        <input type="file" accept="image/*" onChange={onFile} disabled={busy} hidden />
      </label>
      <p className="hint" style={{ margin: '8px 0 12px' }}>
        {t('mPhotosHint')}
      </p>
      {photoErr && <div className="form-err">{t('mPhotoErr')}</div>}

      {photos.length === 0 && <p className="hint">{t('mNoPhotos')}</p>}

      {photos.length > 0 && (
        <div className="photo-grid">
          {photos.map((p) => (
            <div key={p.id} className="photo">
              {urls[p.id] && <img src={urls[p.id]} alt="" />}
              <span className="photo-date">{fmtFull(p.dateKey)}</span>
              <button className="photo-x" onClick={() => removePhoto(p.id)} aria-label={t('mDelete')}>
                ✕
              </button>
            </div>
          ))}
        </div>
      )}

      {photos.length >= 2 ? (
        <>
          <h2 className="section-title" style={{ marginTop: 24 }}>
            {t('mCompare')}
          </h2>
          <div className="cmp-selects">
            <label>
              <span>{t('mBefore')}</span>
              <select value={beforeId} onChange={(e) => setCmp({ ...cmp, before: Number(e.target.value) })}>
                {photos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {fmtFull(p.dateKey)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>{t('mAfter')}</span>
              <select value={afterId} onChange={(e) => setCmp({ ...cmp, after: Number(e.target.value) })}>
                {photos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {fmtFull(p.dateKey)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="compare">
            {urls[afterId] && <img className="cmp-img" src={urls[afterId]} alt="" />}
            <div className="cmp-before" style={{ clipPath: 'inset(0 ' + (100 - pos) + '% 0 0)' }}>
              {urls[beforeId] && <img className="cmp-img" src={urls[beforeId]} alt="" />}
            </div>
            <div className="cmp-line" style={{ left: pos + '%' }} />
            <span className="cmp-tag left">{t('mBefore')}</span>
            <span className="cmp-tag right">{t('mAfter')}</span>
          </div>
          <input
            className="cmp-range"
            type="range"
            min="0"
            max="100"
            value={pos}
            onChange={(e) => setPos(Number(e.target.value))}
          />
        </>
      ) : (
        photos.length === 1 && <p className="hint">{t('mCompareNeed')}</p>
      )}
    </div>
  )
}
