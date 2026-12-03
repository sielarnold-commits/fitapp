import { useState } from 'react'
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
import { EX_BY_ID } from './exercises.js'

const RATE_ICON = { hard: '😤', ok: '👌', easy: '😎' }
const fmtDate = (k) => k.split('-').reverse().slice(0, 2).join('.')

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

function Chart({ data, dataKey, name }) {
  return (
    <div className="chart-card">
      <ResponsiveContainer width="100%" height={190}>
        <LineChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid stroke="#26262e" vertical={false} />
          <XAxis dataKey="label" tick={{ fill: '#8a8a96', fontSize: 11 }} stroke="#26262e" />
          <YAxis
            tick={{ fill: '#8a8a96', fontSize: 11 }}
            stroke="#26262e"
            domain={['dataMin - 5', 'dataMax + 5']}
            allowDecimals={false}
          />
          <Tooltip {...tooltipStyle} />
          <Line
            type="monotone"
            dataKey={dataKey}
            name={name}
            stroke="#c6ff3d"
            strokeWidth={3}
            dot={{ r: 4, fill: '#c6ff3d', strokeWidth: 0 }}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

export default function Progress({ history }) {
  const { lang, t } = useLang()
  const [selected, setSelected] = useState(null)

  if (history.length === 0) {
    return (
      <div className="placeholder">
        <div className="placeholder-icon">📈</div>
        <p>{t('noHistory')}</p>
      </div>
    )
  }

  // Тоннаж по тренировкам (от старых к новым)
  const tonnageData = history
    .filter((h) => h.tonnage > 0)
    .slice()
    .reverse()
    .map((h) => ({ label: fmtDate(h.dateKey), tonnage: h.tonnage }))

  // Упражнения с весом: id -> записи (от новых к старым)
  const byEx = {}
  history.forEach((h) => {
    ;(h.exercises || []).forEach((e) => {
      if (e.kg > 0) {
        if (!byEx[e.id]) byEx[e.id] = []
        byEx[e.id].push({ dateKey: h.dateKey, kg: e.kg, reps: e.reps, sets: e.sets })
      }
    })
  })
  const exIds = Object.keys(byEx).filter((id) => EX_BY_ID[id])
  const current = selected && byEx[selected] ? selected : exIds[0]
  const rows = current ? byEx[current] : []
  const weightData = rows
    .slice()
    .reverse()
    .map((r) => ({ label: fmtDate(r.dateKey), kg: r.kg }))

  return (
    <div className="fade">
      <h2 className="section-title">{t('chartTonnage')}</h2>
      {tonnageData.length > 0 ? (
        <Chart data={tonnageData} dataKey="tonnage" name={t('tonnageLbl')} />
      ) : (
        <p className="hint">{t('noWeighted')}</p>
      )}

      {exIds.length > 0 && (
        <>
          <h2 className="section-title" style={{ marginTop: 24 }}>
            {t('byExercise')}
          </h2>
          <div className="exchips">
            {exIds.map((id) => (
              <button
                key={id}
                className={'exchip' + (id === current ? ' active' : '')}
                onClick={() => setSelected(id)}
              >
                {EX_BY_ID[id].n[lang]}
              </button>
            ))}
          </div>

          <h3 className="chart-title">{t('chartWeight')}</h3>
          <Chart data={weightData} dataKey="kg" name={t('colWeight')} />

          <div className="table">
            <div className="trow thead">
              <span>{t('colDate')}</span>
              <span>{t('colWeight')}</span>
              <span>{t('colSets')}</span>
            </div>
            {rows.map((r, i) => (
              <div key={i} className="trow">
                <span>{fmtDate(r.dateKey)}</span>
                <span>
                  {Math.round(r.kg * 100) / 100} {t('kg')}
                </span>
                <span>
                  {r.sets.length}×{r.reps || '–'} {r.sets.map((x) => (x ? RATE_ICON[x] : '·')).join('')}
                </span>
              </div>
            ))}
          </div>
        </>
      )}

      <h2 className="section-title" style={{ marginTop: 28 }}>
        {t('histTitle')}
      </h2>
      {history.map((h) => {
        const title = h.name
          ? h.name
          : h.catalogId
            ? t('cat_' + h.catalogId)
            : t('type_' + h.type) + (h.variant ? ' ' + h.variant : '')
        const mins = h.durationSec > 0 ? Math.max(1, Math.round(h.durationSec / 60)) : 0
        return (
          <div key={h.id} className="list-row static">
            <span className="list-day">{fmtDate(h.dateKey)}</span>
            <span className="list-main">
              <span className="list-title">{title}</span>
              <span className="list-sub">
                {h.doneCount} / {h.total} {t('exercisesCount')}
                {h.tonnage ? ' · ' + h.tonnage + ' ' + t('kg') : ''}
                {mins ? ' · ' + mins + ' ' + t('min') : ''}
              </span>
            </span>
          </div>
        )
      })}
    </div>
  )
}
