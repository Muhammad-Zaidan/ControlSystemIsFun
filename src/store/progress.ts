import { useSyncExternalStore } from 'react'

export interface Progress {
  lessons: Record<string, { done?: boolean; quiz?: number; quizMax?: number; at?: number }>
  missions: Record<string, number> // stars 0..3
  lastLesson?: string
}

const KEY = 'kl-progress-v1'
const listeners = new Set<() => void>()
let cache: Progress = load()

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { lessons: {}, missions: {}, ...JSON.parse(raw) }
  } catch {
    /* ignore corrupted storage */
  }
  return { lessons: {}, missions: {} }
}

function save(next: Progress) {
  cache = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    /* storage full or disabled */
  }
  listeners.forEach((l) => l())
}

export function useProgress(): Progress {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => cache,
  )
}

export const progress = {
  get: () => cache,
  completeLesson(id: string) {
    save({ ...cache, lessons: { ...cache.lessons, [id]: { ...cache.lessons[id], done: true, at: Date.now() } } })
  },
  visitLesson(id: string) {
    if (cache.lastLesson !== id) save({ ...cache, lastLesson: id })
  },
  setQuiz(id: string, score: number, max: number) {
    const prev = cache.lessons[id]
    const best = Math.max(prev?.quiz ?? 0, score)
    save({ ...cache, lessons: { ...cache.lessons, [id]: { ...prev, quiz: best, quizMax: max } } })
  },
  setMission(id: string, stars: number) {
    if ((cache.missions[id] ?? 0) >= stars) return
    save({ ...cache, missions: { ...cache.missions, [id]: stars } })
  },
  reset() {
    save({ lessons: {}, missions: {} })
  },
}
