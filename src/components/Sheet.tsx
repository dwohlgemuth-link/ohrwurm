import { useEffect, useRef, type ReactNode } from 'react'
import { Icon } from './Icon'

export function Sheet({ title, open, onClose, children }: { title: string; open: boolean; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()} aria-label={title} className="m-0 ml-auto h-dvh max-h-none w-full max-w-md bg-panel text-ink">
      <div className="flex min-h-full flex-col p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-2xl font-semibold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Schließen" className="grid size-11 place-items-center rounded-full hover:bg-raised"><Icon name="close" /></button>
        </div>
        {open && children}
      </div>
    </dialog>
  )
}
