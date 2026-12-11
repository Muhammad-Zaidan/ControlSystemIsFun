import katex from 'katex'
import 'katex/dist/katex.min.css'
import { Fragment, memo, type ReactNode } from 'react'

const cache = new Map<string, string>()
function render(tex: string, display: boolean): string {
  const key = (display ? 'D' : 'I') + tex
  let html = cache.get(key)
  if (!html) {
    html = katex.renderToString(tex, { displayMode: display, throwOnError: false, strict: false, trust: false })
    cache.set(key, html)
  }
  return html
}

export const M = memo(function M({ children, display = false }: { children: string; display?: boolean }) {
  if (display)
    return <div className="math-block" dangerouslySetInnerHTML={{ __html: render(children, true) }} />
  return <span dangerouslySetInnerHTML={{ __html: render(children, false) }} />
})

/**
 * Renders light inline markup:
 *   $...$  inline math     **bold**     *italic*     `code`
 */
export function MathText({ children }: { children: string }): ReactNode {
  const out: ReactNode[] = []
  const re = /(\$[^$]+\$|\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g
  let last = 0
  let m: RegExpExecArray | null
  let k = 0
  while ((m = re.exec(children))) {
    if (m.index > last) out.push(<Fragment key={k++}>{children.slice(last, m.index)}</Fragment>)
    const tok = m[0]
    if (tok.startsWith('$')) out.push(<M key={k++}>{tok.slice(1, -1)}</M>)
    else if (tok.startsWith('**')) out.push(<strong key={k++}>{tok.slice(2, -2)}</strong>)
    else if (tok.startsWith('`')) out.push(<code key={k++}>{tok.slice(1, -1)}</code>)
    else out.push(<em key={k++}>{tok.slice(1, -1)}</em>)
    last = m.index + tok.length
  }
  if (last < children.length) out.push(<Fragment key={k++}>{children.slice(last)}</Fragment>)
  return <>{out}</>
}
