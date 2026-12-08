'use client'

import * as React from 'react'
import { useTopLoader } from 'nextjs-toploader'
import { Loader2, CheckCircle2, AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useUploadStatus, clearUploadStatus } from '@/lib/upload-status'

/** Pill status upload (kanan bawah) + bar di atas layar, untuk semua upload admin. */
export function UploadIndicator() {
  const { state, label, progress } = useUploadStatus()
  const loader = useTopLoader()

  React.useEffect(() => {
    if (state === 'busy') {
      loader.start()
      return
    }
    if (state === 'idle') return
    loader.done()
    const t = window.setTimeout(clearUploadStatus, 2000)
    return () => window.clearTimeout(t)
    // loader berasal dari hook pihak ketiga dan identitasnya berubah tiap render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state])

  if (state === 'idle') return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-[100] w-64 p-3 rounded-2xl glass-panel border border-slate-300 dark:border-slate-800/40 shadow-lg"
    >
      <div className="flex items-center gap-2.5 text-xs font-semibold text-foreground">
        {state === 'busy' && <Loader2 className="w-4 h-4 animate-spin text-primary shrink-0" />}
        {state === 'done' && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
        {state === 'error' && <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />}
        <span className="truncate">{label}</span>
      </div>
      <div className="mt-2 h-1 rounded-full bg-foreground/10 overflow-hidden">
        <div
          className={cn(
            'h-full rounded-full transition-[width] duration-500 ease-out',
            state === 'error' ? 'bg-red-500' : state === 'done' ? 'bg-emerald-500' : 'bg-primary'
          )}
          style={{ width: `${Math.round(progress * 100)}%` }}
        />
      </div>
    </div>
  )
}
