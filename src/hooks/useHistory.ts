import { useCallback, useState } from 'react'
import type { HistoryEntry } from '../types'
import { addEntry, loadHistory, saveHistory } from '../services/historyStore'

export function useHistory() {
  const [entries, setEntries] = useState(loadHistory)
  const [canStore, setCanStore] = useState(true)

  const update = useCallback((change: (e: HistoryEntry[]) => HistoryEntry[]) => {
    // Frisch laden, damit ein zweiter offener Tab nichts überschreibt
    const next = change(loadHistory())
    setCanStore(saveHistory(next))
    setEntries(next)
  }, [])

  return {
    entries,
    canStore,
    add: useCallback((entry: HistoryEntry) => update((all) => addEntry(all, entry)), [update]),
    toggleStar: (id: string) => update((all) => all.map((e) => (e.id === id ? { ...e, starred: !e.starred } : e))),
    remove: (id: string) => update((all) => all.filter((e) => e.id !== id)),
    clearUnstarred: () => update((all) => all.filter((e) => e.starred)),
  }
}
