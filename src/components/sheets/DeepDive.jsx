import { BookMarked, ExternalLink } from 'lucide-react'
import { RichText } from '../ui/MathText.jsx'

/**
 * Deep dive for one lesson: longer explanations that work offline, then specific chapters in
 * real textbooks for when one lesson is not enough. Links open only with a connection.
 *
 * deepDive: { sections: [{ title, body: [paragraph] }], reading: [{ source, where, why, url? }] }
 */
export default function DeepDive({ deepDive }) {
  if (!deepDive) return <p className="text-sm text-slate-400">No deep dive is written for this lesson yet.</p>
  return (
    <div>
      <div className="space-y-5">
        {deepDive.sections.map((sec) => (
          <section key={sec.title}>
            <h3 className="text-base font-semibold text-white">{sec.title}</h3>
            <div className="mt-1.5 space-y-2.5">
              {sec.body.map((para, i) => (
                <p key={i} className="text-[15px] leading-relaxed text-slate-300">
                  <RichText text={para} />
                </p>
              ))}
            </div>
          </section>
        ))}
      </div>

      <section className="mt-6">
        <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-violet-300">
          <BookMarked size={14} /> Read further
        </h3>
        <ul className="mt-2 space-y-2">
          {deepDive.reading.map((r) => (
            <li key={`${r.source}-${r.where}`} className="rounded-2xl border border-white/10 bg-ink-800 p-3">
              <div className="text-sm font-semibold text-white">{r.source}</div>
              <div className="text-sm text-violet-200">{r.where}</div>
              <p className="mt-1 text-[13px] leading-snug text-slate-400">
                <RichText text={r.why} />
              </p>
              {r.url && (
                <a
                  href={r.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex min-h-10 items-center gap-1.5 rounded-full bg-white/5 px-3 text-xs font-semibold text-accent-200 active:bg-white/10"
                >
                  <ExternalLink size={13} /> Open free online edition
                </a>
              )}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-slate-500">Links need a connection. Everything above them works offline.</p>
      </section>
    </div>
  )
}
