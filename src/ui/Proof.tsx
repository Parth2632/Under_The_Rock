import type { ProofLabel, Source } from '../day/types'

/** Where a fact comes from: its label and links to the pages. */
export function Proof({ label, sources }: { label?: ProofLabel; sources: Source[] }) {
  const links = sources.filter((s, i) => sources.findIndex((o) => o.url === s.url) === i)
  return (
    <p className="proof">
      {label && <strong className="label">{label}</strong>}
      {links.map((s) => (
        <a key={s.url} href={s.url} target="_blank" rel="noreferrer" title={`“${s.quote}”`}>{s.title}</a>
      ))}
    </p>
  )
}
