import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ui, type UIKey } from './ui'

export type Lang = 'id' | 'en'
/** A bilingual string. Plain strings are language-neutral (formulas, names). */
export type L = { id: string; en: string } | string

export const tr = (l: L | undefined, lang: Lang): string => (l === undefined ? '' : typeof l === 'string' ? l : l[lang] ?? l.id)

interface Ctx {
  lang: Lang
  setLang: (l: Lang) => void
  t: (l: L | undefined) => string
  u: (k: UIKey, vars?: Record<string, string | number>) => string
}

const LangCtx = createContext<Ctx | null>(null)

function initialLang(): Lang {
  const saved = localStorage.getItem('kl-lang')
  if (saved === 'id' || saved === 'en') return saved
  return navigator.language?.toLowerCase().startsWith('id') ? 'id' : 'id'
}

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang)
  const setLang = useCallback((l: Lang) => {
    setLangState(l)
    localStorage.setItem('kl-lang', l)
  }, [])
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])
  const value = useMemo<Ctx>(
    () => ({
      lang,
      setLang,
      t: (l) => tr(l, lang),
      u: (k, vars) => {
        let s = tr(ui[k], lang)
        if (vars) for (const [key, v] of Object.entries(vars)) s = s.replaceAll(`{${key}}`, String(v))
        return s
      },
    }),
    [lang, setLang],
  )
  return <LangCtx.Provider value={value}>{children}</LangCtx.Provider>
}

export function useLang(): Ctx {
  const v = useContext(LangCtx)
  if (!v) throw new Error('useLang outside provider')
  return v
}
