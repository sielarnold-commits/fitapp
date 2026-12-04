import { useMemo } from 'react'
import { useLang } from './i18n.jsx'
import { figureSvg, isSingle } from './figures.js'

// Картинка упражнения: человечек в начале и в конце движения со стрелкой
export default function ExerciseFigure({ exId }) {
  const { t } = useLang()
  const svg = useMemo(() => figureSvg(exId), [exId])
  if (!svg) return null
  const single = isSingle(exId)
  return (
    <div className="ex-fig" aria-hidden="true">
      <div dangerouslySetInnerHTML={{ __html: svg }} />
      <div className="fig-cap">
        {single ? (
          <span>{t('figHold')}</span>
        ) : (
          <>
            <span>1 · {t('figStart')}</span>
            <span>2 · {t('figEnd')}</span>
          </>
        )}
      </div>
    </div>
  )
}
