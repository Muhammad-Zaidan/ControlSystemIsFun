import { Link } from 'react-router-dom'
import { useLang } from '../i18n'
import { levels } from '../content/curriculum'
import { useProgress } from '../store/progress'
import Icon from '../components/ui/Icon'

export default function Learn() {
  const { t, u } = useLang()
  const prog = useProgress()
  return (
    <div className="container">
      <header className="page-head">
        <div className="eyebrow">{t({ id: 'Kurikulum', en: 'Curriculum' })}</div>
        <h1>{t({ id: 'Jalur belajar: nol sampai mahir', en: 'Learning path: zero to expert' })}</h1>
        <p>
          {t({
            id: '12 level, dari intuisi tanpa rumus sampai kendali optimal dan prediktif. Setiap bab punya visual interaktif, contoh, analogi, kuis singkat, dan tautan ke E-Trainer untuk langsung mencoba.',
            en: '12 levels, from formula-free intuition to optimal and predictive control. Each lesson has interactive visuals, examples, analogies, a short quiz, and links to the E-Trainer to try things right away.',
          })}
        </p>
      </header>
      {levels.map((lv) => {
        const live = lv.lessons.filter((l) => !('soon' in l))
        const done = live.filter((l) => prog.lessons[l.id]?.done).length
        return (
          <section key={lv.id} className={`card level ${live.length ? 'live' : ''}`} id={lv.id}>
            <div className="level-head">
              <div className="level-num">L{lv.num}</div>
              <div>
                <h2>{t(lv.title)}</h2>
                <p>{t(lv.summary)}</p>
              </div>
              <div className="level-prog">
                {live.length ? (
                  <>
                    <span>
                      {done}/{live.length} {t({ id: 'selesai', en: 'done' })}
                    </span>
                    <span className="bar">
                      <i style={{ width: `${(100 * done) / live.length}%` }} />
                    </span>
                  </>
                ) : (
                  <span className="badge">{u('comingSoon')}</span>
                )}
              </div>
            </div>
            <div className="lessons">
              {lv.lessons.map((l, i) =>
                'soon' in l ? (
                  <div key={l.id} className="lesson-row soon">
                    <span className="lesson-idx">{i + 1}</span>
                    <span className="lr-t">{t(l.title)}</span>
                    <span className="lesson-meta">
                      <Icon name="lock" size={13} />
                      <span className="hide-xs">{u('comingSoon')}</span>
                    </span>
                  </div>
                ) : (
                  <Link key={l.id} to={`/learn/${l.id}`} className="lesson-row">
                    <span className={`lesson-idx ${prog.lessons[l.id]?.done ? 'done' : ''}`}>{prog.lessons[l.id]?.done ? <Icon name="check" size={14} /> : i + 1}</span>
                    <span>
                      <span className="lr-t">{t(l.title)}</span>
                      <br />
                      <span className="lr-s">{t(l.summary)}</span>
                    </span>
                    <span className="lesson-meta">
                      <span className="hide-xs">{u('minutes', { n: l.minutes })}</span>
                      <Icon name="right" size={16} />
                    </span>
                  </Link>
                ),
              )}
            </div>
          </section>
        )
      })}
      <div style={{ height: 32 }} />
    </div>
  )
}
