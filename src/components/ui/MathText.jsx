import { memo, useMemo } from 'react'
import katex from 'katex'

const cache = new Map()

function renderTex(tex, displayMode) {
  const key = `${displayMode ? 'D' : 'I'}:${tex}`
  if (cache.has(key)) return cache.get(key)
  let html
  try {
    html = katex.renderToString(tex, { displayMode, throwOnError: false, strict: 'ignore' })
  } catch {
    html = tex
  }
  cache.set(key, html)
  return html
}

/** A single TeX expression. display = true centers it on its own line. */
export const TeX = memo(function TeX({ tex, display = false, className = '' }) {
  const html = useMemo(() => renderTex(tex, display), [tex, display])
  const Tag = display ? 'div' : 'span'
  return <Tag className={className} dangerouslySetInnerHTML={{ __html: html }} />
})

/** Splits "text with $inline math$ in it" into text and math parts. */
function splitMath(text) {
  const parts = []
  const re = /\$([^$]+)\$/g
  let last = 0
  let m
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push({ math: false, v: text.slice(last, m.index) })
    parts.push({ math: true, v: m[1] })
    last = m.index + m[0].length
  }
  if (last < text.length) parts.push({ math: false, v: text.slice(last) })
  return parts
}

/** Plain text with $...$ inline math rendered by KaTeX. */
export const RichText = memo(function RichText({ text = '', className = '' }) {
  const parts = useMemo(() => splitMath(text), [text])
  return (
    <span className={className}>
      {parts.map((p, i) => (p.math ? <TeX key={i} tex={p.v} /> : <span key={i}>{p.v}</span>))}
    </span>
  )
})
