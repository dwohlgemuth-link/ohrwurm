import type { HistoryEntry } from '../types'

const KEY = 'ohrwurm.history.v1'
const MAX_UNSTARRED = 20

export function loadHistory(): HistoryEntry[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(data) ? data.filter((e) => e?.id && e?.hints && Array.isArray(e?.candidates)) : []
  } catch {
    return []
  }
}

/** Gibt false zurück, wenn der Browser nichts speichern lässt (privater Modus, voll). */
export function saveHistory(entries: HistoryEntry[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(entries))
    return true
  } catch {
    return false
  }
}

/** Gespeicherte Anfragen bleiben, von den übrigen nur die neuesten. */
export function addEntry(entries: HistoryEntry[], entry: HistoryEntry): HistoryEntry[] {
  let unstarred = 0
  return [entry, ...entries.filter((e) => e.id !== entry.id)].filter((e) => e.starred || ++unstarred <= MAX_UNSTARRED)
}
