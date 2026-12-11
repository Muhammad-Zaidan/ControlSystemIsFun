import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useLang } from '../i18n'
import { allLessons, lessonById, levelOf } from '../content/curriculum'
import type { Block, QuizQ } from '../content/types'
import { M, MathText } from '../components/ui/Math'
import Icon from '../components/ui/Icon'
import { widgets } from './widgets'
import { progress, useProgress } from '../store/progress'
import { missions } from '../trainer/missions'
import { plantById } from '../lib/sim/plants'
import NotFound from '../pages/NotFound'
import './lesson.css'

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

function BlockView({ b }: { b: Block }) {
  const { t, u } = useLang()
  switch (b.t) {
    case 'p':
      return (
        <p>
          <MathText>{t(b.c)}</MathText>
        </p>
      )
    case 'h':
      return <h2 id={slug(t(b.c))}>{t(b.c)}</h2>
    case 'math':
      return <M display>{b.tex}</M>
    case 'analogy':
      return (
        <aside className="callout analogy">
          <div className="callout-h">
            <Icon name="bulb" size={16} /> {t(b.title ?? { id: 'Analogi', en: 'Analogy' })}
          </div>
          <p>
            <MathText>{t(b.c)}</MathText>
          </p>
        </aside>
      )
    case 'key':
      return (
        <aside className="callout key">
          <div className="callout-h">
            <Icon name="star" size={16} /> {t({ id: 'Inti', en: 'Key idea' })}
          </div>
          <p>
            <MathText>{t(b.c)}</MathText>
          </p>
        </aside>
      )
    case 'warn':
      return (
        <aside className="callout warn">
          <div className="callout-h">
            <Icon name="alert" size={16} /> {t({ id: 'Perhatian', en: 'Watch out' })}
          </div>
          <p>
            <MathText>{t(b.c)}</MathText>
          </p>
        </aside>
      )
    case 'example':
      return (
        <div className="example">
          <div className="example-h">
            <Icon name="grad" size={16} /> {t(b.title)}
          </div>
          <ol>
            {b.steps.map((s, i) => (
              <li key={i}>
                <MathText>{t(s)}</MathText>
              </li>
            ))}
          </ol>
        </div>
      )
    case 'list': {
      const Tag = b.ordered ? 'ol' : 'ul'
      return (
        <Tag className="lst">
          {b.items.map((it, i) => (
            <li key={i}>
              <MathText>{t(it)}</MathText>
            </li>
          ))}
        </Tag>
      )
    }
    case 'table':
      return (
        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr>
                {b.head.map((h, i) => (
                  <th key={i}>
                    <MathText>{t(h)}</MathText>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {b.rows.map((r, i) => (
                <tr key={i}>
                  {r.map((c, j) => (
                    <td key={j}>
                      <MathText>{t(c)}</MathText>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    case 'widget': {
      const W = widgets[b.name]
      if (!W) return null
      return (
        <figure className="figure">
          <div className="figure-tag">
            <Icon name="activity" size={14} /> {t({ id: 'Interaktif', en: 'Interactive' })}
          </div>
          <W {...(b.props ?? {})} />
          {b.caption && (
            <figcaption>
              <MathText>{t(b.caption)}</MathText>
            </figcaption>
          )}
        </figure>
      )
    }
    case 'code':
      return (
        <figure className="codefig">
          {b.caption && (
            <figcaption>
              <Icon name="code" size={14} /> {t(b.caption)}
            </figcaption>
          )}
          <pre>
            <code>{b.code}</code>
          </pre>
        </figure>
      )
    case 'trainer': {
      const pl = plantById(b.plant)
      const ms = b.mission ? missions.find((m) => m.id === b.mission) : null
      return (
        <Link className="trainer-cta" to={`/trainer/${b.plant}${ms ? `?mission=${ms.id}` : ''}`}>
          <span className="tc-ic">
            <Icon name={ms ? 'flag' : 'sliders'} size={18} />
          </span>
          <span className="tc-body">
            <span className="tc-tag">
              {u('openTrainer')} · {t(pl.short)}
              {ms ? ` · ${t({ id: 'Misi', en: 'Mission' })}: ${t(ms.title)}` : ''}
            </span>
            <span>
              <MathText>{t(b.c)}</MathText>
            </span>
          </span>
          <Icon name="arrow" size={18} />
        </Link>
      )
    }
  }
}

function Quiz({ lessonId, qs }: { lessonId: string; qs: QuizQ[] }) {
  const { t, u } = useLang()
  const [ans, setAns] = useState<(number | null)[]>(() => qs.map(() => null))
  const [checked, setChecked] = useState(false)
  const score = ans.filter((a, i) => a === qs[i].answer).length
  const all = ans.every((a) => a !== null)
  return (
    <section className="quiz" aria-labelledby="quiz-h">
      <h2 id="quiz-h">
        <Icon name="check" size={20} /> {u('quiz')}
      </h2>
      {qs.map((q, i) => (
        <div key={i} className="quiz-q">
          <div className="quiz-text">
            <span className="quiz-n">{i + 1}</span>
            <span>
              <MathText>{t(q.q)}</MathText>
            </span>
          </div>
          <div className="quiz-opts" role="radiogroup">
            {q.options.map((o, j) => {
              const state = checked ? (j === q.answer ? 'right' : ans[i] === j ? 'wrong' : '') : ans[i] === j ? 'picked' : ''
              return (
                <button key={j} role="radio" aria-checked={ans[i] === j} className={`quiz-opt ${state}`} disabled={checked} onClick={() => setAns(ans.map((a, k) => (k === i ? j : a)))}>
                  <span className="quiz-radio" />
                  <span>
                    <MathText>{t(o)}</MathText>
                  </span>
                </button>
              )
            })}
          </div>
          {checked && (
            <p className={`quiz-explain ${ans[i] === q.answer ? 'ok' : 'bad'}`}>
              <Icon name={ans[i] === q.answer ? 'check' : 'info'} size={14} />
              <span>
                <MathText>{t(q.explain)}</MathText>
              </span>
            </p>
          )}
        </div>
      ))}
      <div className="quiz-foot">
        {checked ? (
          <>
            <b>
              {score}/{qs.length} {t({ id: 'benar', en: 'correct' })}
            </b>
            <button className="btn btn-sm" onClick={() => { setAns(qs.map(() => null)); setChecked(false) }}>
              <Icon name="reset" size={14} /> {u('tryAgain')}
            </button>
          </>
        ) : (
          <button
            className="btn btn-primary"
            disabled={!all}
            onClick={() => {
              setChecked(true)
              progress.setQuiz(lessonId, score, qs.length)
            }}
          >
            {u('check')}
          </button>
        )}
      </div>
    </section>
  )
}

export default function LessonPage() {
  const { lessonId = '' } = useParams()
  const { t, u } = useLang()
  const prog = useProgress()
  const lesson = lessonById(lessonId)
  useEffect(() => {
    if (lesson) progress.visitLesson(lesson.id)
  }, [lesson])
  if (!lesson) return <NotFound />
  const level = levelOf(lesson.id)!
  const idx = allLessons.findIndex((l) => l.id === lesson.id)
  const prev = allLessons[idx - 1]
  const next = allLessons[idx + 1]
  const done = !!prog.lessons[lesson.id]?.done
  const headings = lesson.blocks.filter((b): b is Extract<Block, { t: 'h' }> => b.t === 'h')
  const posInLevel = level.lessons.findIndex((l) => l.id === lesson.id) + 1

  return (
    <div className="container lesson-layout">
      <aside className="lesson-toc">
        <Link to="/learn" className="toc-back">
          <Icon name="left" size={14} /> {t({ id: 'Semua materi', en: 'All lessons' })}
        </Link>
        <div className="toc-level">
          L{level.num} · {t(level.title)}
        </div>
        <ol className="toc-lessons">
          {level.lessons.map((l) => (
            <li key={l.id}>
              {'soon' in l ? (
                <span className="subtle">{t(l.title)}</span>
              ) : (
                <Link to={`/learn/${l.id}`} className={l.id === lesson.id ? 'cur' : ''}>
                  {prog.lessons[l.id]?.done && <Icon name="check" size={13} className="toc-done" />}
                  {t(l.title)}
                </Link>
              )}
            </li>
          ))}
        </ol>
        {headings.length > 0 && (
          <>
            <div className="toc-level">{u('onThisPage')}</div>
            <ul className="toc-heads">
              {headings.map((h, i) => (
                <li key={i}>
                  <a href={`#${slug(t(h.c))}`} onClick={(e) => { e.preventDefault(); document.getElementById(slug(t(h.c)))?.scrollIntoView({ behavior: 'smooth' }) }}>
                    {t(h.c)}
                  </a>
                </li>
              ))}
            </ul>
          </>
        )}
      </aside>

      <article className="lesson">
        <header className="lesson-head">
          <div className="eyebrow">
            Level {level.num} · {t(level.title)} · {t({ id: 'Bab', en: 'Lesson' })} {posInLevel}
          </div>
          <h1>{t(lesson.title)}</h1>
          <p className="lesson-sum">{t(lesson.summary)}</p>
          <div className="lesson-badges">
            <span className="badge">
              <Icon name="book" size={13} /> {u('minutes', { n: lesson.minutes })}
            </span>
            {done && (
              <span className="badge badge-ok">
                <Icon name="check" size={13} /> {u('lessonDoneYes')}
              </span>
            )}
          </div>
          <div className="objectives">
            <div className="obj-h">{u('objectives')}:</div>
            <ul>
              {lesson.objectives.map((o, i) => (
                <li key={i}>
                  <Icon name="check" size={14} />
                  <span>
                    <MathText>{t(o)}</MathText>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </header>

        <div className="lesson-body">
          {lesson.blocks.map((b, i) => (
            <BlockView key={i} b={b} />
          ))}
        </div>

        {lesson.quiz.length > 0 && <Quiz key={lesson.id} lessonId={lesson.id} qs={lesson.quiz} />}

        <div className="lesson-done">
          <button className={`btn btn-lg ${done ? '' : 'btn-primary'}`} onClick={() => progress.completeLesson(lesson.id)} disabled={done}>
            <Icon name="check" size={18} /> {done ? u('lessonDoneYes') : u('lessonDone')}
          </button>
        </div>

        <nav className="lesson-nav" aria-label="lesson navigation">
          {prev ? (
            <Link to={`/learn/${prev.id}`} className="ln prev">
              <span className="subtle">
                <Icon name="left" size={14} /> {u('prev')}
              </span>
              <b>{t(prev.title)}</b>
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link to={`/learn/${next.id}`} className="ln next">
              <span className="subtle">
                {u('next')} <Icon name="right" size={14} />
              </span>
              <b>{t(next.title)}</b>
            </Link>
          ) : (
            <Link to="/trainer" className="ln next">
              <span className="subtle">
                {u('next')} <Icon name="right" size={14} />
              </span>
              <b>E-Trainer</b>
            </Link>
          )}
        </nav>
      </article>
    </div>
  )
}
