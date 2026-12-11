import type { L } from '../i18n'

export type Block =
  | { t: 'p'; c: L }
  | { t: 'h'; c: L; id?: string }
  | { t: 'math'; tex: string }
  | { t: 'analogy'; title?: L; c: L }
  | { t: 'key'; c: L }
  | { t: 'warn'; c: L }
  | { t: 'example'; title: L; steps: L[] }
  | { t: 'list'; items: L[]; ordered?: boolean }
  | { t: 'widget'; name: string; props?: Record<string, unknown>; caption?: L }
  | { t: 'code'; lang: string; code: string; caption?: L }
  | { t: 'table'; head: L[]; rows: L[][] }
  | { t: 'trainer'; plant: string; mission?: string; c: L }

export interface QuizQ {
  q: L
  options: L[]
  answer: number
  explain: L
}

export interface Lesson {
  id: string
  title: L
  summary: L
  minutes: number
  objectives: L[]
  blocks: Block[]
  quiz: QuizQ[]
}

export interface Level {
  id: string
  num: number
  title: L
  summary: L
  lessons: (Lesson | { id: string; title: L; soon: true })[]
}
