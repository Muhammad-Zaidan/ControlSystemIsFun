import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../i18n'
import { allLessons, levelOf } from '../content/curriculum'
import { progress, useProgress } from '../store/progress'
import { missions } from '../trainer/missions'
import { plantById } from '../lib/sim/plants'
import { Stars } from '../trainer/Stars'
import Icon from '../components/ui/Icon'

export default function ProgressPage() {
  const { t } = useLang()
  const prog = useProgress()
  const [confirmReset, setConfirmReset] = useState(false)
  const doneLessons = allLessons.filter((l) => prog.lessons[l.id]?.done).length
  const stars = missions.reduce((s, m) => s + (prog.missions[m.id] ?? 0), 0)
  const quizzes = allLessons.filter((l) => prog.lessons[l.id]?.quizMax)
  const quizPct = quizzes.length ? Math.round((100 * quizzes.reduce((s, l) => s + (prog.lessons[l.id].quiz ?? 0), 0)) / quizzes.reduce((s, l) => s + (prog.lessons[l.id].quizMax ?? 1), 0)) : null
  const last = prog.lastLesson ? allLessons.find((l) => l.id === prog.lastLesson) : null
  const nextL = allLessons.find((l) => !prog.lessons[l.id]?.done)
  return (
    <div className="container">
      <header className="page-head">
        <div className="eyebrow">{t({ id: 'Progres', en: 'Progress' })}</div>
        <h1>{t({ id: 'Perjalanan belajarmu', en: 'Your learning journey' })}</h1>
        <p>{t({ id: 'Disimpan di peramban ini saja (tanpa akun).', en: 'Stored in this browser only (no account).' })}</p>
      </header>
      <div className="prog-grid">
        <div className="card prog-stat">
          <b>
            {doneLessons}/{allLessons.length}
          </b>
          <span>{t({ id: 'bab selesai', en: 'lessons completed' })}</span>
          <div className="bar" style={{ width: '100%', marginTop: 10 }}>
            <i style={{ width: `${(100 * doneLessons) / allLessons.length}%` }} />
          </div>
        </div>
        <div className="card prog-stat">
          <b>
            {stars}/{missions.length * 3} ★
          </b>
          <span>{t({ id: 'bintang misi E-Trainer', en: 'E-Trainer mission stars' })}</span>
        </div>
        <div className="card prog-stat">
          <b>{quizPct === null ? '—' : `${quizPct}%`}</b>
          <span>{t({ id: 'skor kuis terbaik rata-rata', en: 'average best quiz score' })}</span>
        </div>
      </div>
      <div className="hero-cta" style={{ marginTop: 0, marginBottom: 28 }}>
        {(nextL || last) && (
          <Link className="btn btn-primary" to={`/learn/${(nextL ?? last)!.id}`}>
            <Icon name="play" size={16} /> {t({ id: 'Lanjutkan', en: 'Continue' })}: {t((nextL ?? last)!.title)}
          </Link>
        )}
      </div>

      <h2>{t({ id: 'Misi E-Trainer', en: 'E-Trainer missions' })}</h2>
      <div className="card lessons" style={{ marginBottom: 28 }}>
        {missions.map((m) => (
          <Link key={m.id} to={`/trainer/${m.plant}?mission=${m.id}`} className="lesson-row">
            <span className="lesson-idx">{m.level}</span>
            <span>
              <span className="lr-t">{t(m.title)}</span>
              <br />
              <span className="lr-s">{t(plantById(m.plant).name)}</span>
            </span>
            <Stars n={prog.missions[m.id] ?? 0} />
          </Link>
        ))}
      </div>

      <h2>{t({ id: 'Bab', en: 'Lessons' })}</h2>
      <div className="card lessons" style={{ marginBottom: 28 }}>
        {allLessons.map((l) => {
          const p = prog.lessons[l.id]
          return (
            <Link key={l.id} to={`/learn/${l.id}`} className="lesson-row">
              <span className={`lesson-idx ${p?.done ? 'done' : ''}`}>{p?.done ? <Icon name="check" size={14} /> : `L${levelOf(l.id)?.num}`}</span>
              <span className="lr-t">{t(l.title)}</span>
              <span className="lesson-meta">{p?.quizMax ? `${t({ id: 'Kuis', en: 'Quiz' })} ${p.quiz}/${p.quizMax}` : ''}</span>
            </Link>
          )
        })}
      </div>
      {confirmReset ? (
        <div className="hero-cta" style={{ marginTop: 0, alignItems: 'center' }}>
          <span>{t({ id: 'Hapus semua progres di peramban ini?', en: 'Erase all progress in this browser?' })}</span>
          <button className="btn btn-sm" style={{ color: 'var(--danger)' }} onClick={() => { progress.reset(); setConfirmReset(false) }}>
            {t({ id: 'Ya, hapus', en: 'Yes, erase' })}
          </button>
          <button className="btn btn-sm btn-ghost" onClick={() => setConfirmReset(false)}>
            {t({ id: 'Batal', en: 'Cancel' })}
          </button>
        </div>
      ) : (
        <button className="btn btn-ghost" onClick={() => setConfirmReset(true)}>
          <Icon name="reset" size={16} /> {t({ id: 'Atur ulang progres', en: 'Reset progress' })}
        </button>
      )}
      <div style={{ height: 40 }} />
    </div>
  )
}
