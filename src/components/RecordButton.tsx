import { Icon } from './Icon'

interface Props {
  listening: boolean
  elapsed: number
  limit: number
  onClick: () => void
}

const R = 60
const CIRCUMFERENCE = 2 * Math.PI * R

export function RecordButton({ listening, elapsed, limit, onClick }: Props) {
  const left = Math.max(0, Math.ceil(limit - elapsed))
  return (
    <button type="button" onClick={onClick} aria-label={listening ? 'Aufnahme beenden' : 'Aufnahme starten'} className="group relative grid size-40 place-items-center rounded-full">
      <svg viewBox="0 0 136 136" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="68" cy="68" r={R} fill="none" stroke="#65436a" strokeWidth="6" />
        {listening && (
          <circle cx="68" cy="68" r={R} fill="none" stroke="#f6d06f" strokeWidth="6" strokeLinecap="round" strokeDasharray={CIRCUMFERENCE} strokeDashoffset={CIRCUMFERENCE * (elapsed / limit)} />
        )}
      </svg>
      <span className="grid size-31 place-items-center rounded-full bg-worm text-ground transition-transform group-hover:scale-105 group-active:scale-95">
        {listening ? (
          <span className="flex flex-col items-center leading-none">
            <Icon name="stop" size={34} filled />
            <span className="mt-1 text-lg font-bold tabular-nums" role="timer">{left} s</span>
          </span>
        ) : (
          <Icon name="mic" size={56} />
        )}
      </span>
    </button>
  )
}
