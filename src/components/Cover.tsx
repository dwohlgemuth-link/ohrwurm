import type { Candidate } from '../types'
import { parseNotation } from '../audio/melody'

const PALETTES = [['#ff9aa8', '#6b2440'], ['#f6d06f', '#6a3d12'], ['#b5d98a', '#234a34'], ['#9ecbe8', '#1f3f66'], ['#e3b1ec', '#59276b'], ['#ffb37c', '#702c1c']]

/** Platzhalter-Cover: die ersten Noten des Songs, sonst die Initialen. */
export function Cover({ candidate: { song, notation }, className = '' }: { candidate: Candidate; className?: string }) {
  if (song.coverUrl) return <img src={song.coverUrl} alt="" loading="lazy" className={`rounded-lg object-cover ${className}`} />
  const hash = [...song.id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)
  const [fg, bg] = PALETTES[hash % PALETTES.length]
  const notes = notation ? parseNotation(notation.split('|')[1]).flatMap((n) => (n.midi === null ? [] : [n.midi])).slice(0, 9) : []
  const low = Math.min(...notes)
  const span = Math.max(5, Math.max(...notes) - low)
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={`shrink-0 rounded-lg ${className}`}>
      <rect width="100" height="100" fill={bg} />
      {notes.length ? (
        notes.map((m, i) => <ellipse key={i} cx={12 + (i * 76) / Math.max(1, notes.length - 1)} cy={78 - ((m - low) / span) * 56} rx="6.5" ry="5" fill={fg} transform={`rotate(-18 ${12 + (i * 76) / Math.max(1, notes.length - 1)} ${78 - ((m - low) / span) * 56})`} />)
      ) : (
        <text x="50" y="63" textAnchor="middle" fontSize="38" fontWeight="700" fill={fg}>{song.title.slice(0, 1).toUpperCase()}</text>
      )}
    </svg>
  )
}
