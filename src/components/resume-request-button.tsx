'use client'

import * as React from 'react'
import { Download, Clock, Loader2, X, Send } from 'lucide-react'
import { requestResumeAction, getResumeAccessAction } from '@/app/admin/actions'
import type { ResumeRequestStatus } from '@/lib/types'

const STORAGE_KEY = 'resume_request_id'

const primaryBtn =
  'flex items-center gap-2 px-5 py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 hover:scale-[1.02] active:scale-[0.98] transition-all shadow-lg shadow-primary/20 text-sm cursor-pointer'
const mutedBtn =
  'flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-200/50 dark:bg-slate-800/50 text-muted-foreground font-semibold text-sm border border-slate-300/10 cursor-not-allowed'
const inputCls =
  'w-full px-4 py-3 rounded-xl bg-white/5 border border-slate-300 dark:border-white/25 text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary/50 text-sm transition-all'
const labelCls = 'text-xs font-bold text-muted-foreground uppercase tracking-wider'

/**
 * Tombol CV di beranda. Pengunjung harus minta izin dulu; id permintaan disimpan di
 * localStorage dan statusnya dicek ke server. Link CV hanya datang setelah admin approve.
 */
export function ResumeRequestButton({ hasResume }: { hasResume: boolean }) {
  const [status, setStatus] = React.useState<ResumeRequestStatus | 'none' | 'loading'>('loading')
  const [url, setUrl] = React.useState<string>()
  const [open, setOpen] = React.useState(false)
  const [sending, setSending] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    const id = localStorage.getItem(STORAGE_KEY)
    ;(id ? getResumeAccessAction(id) : Promise.resolve({ status: null, url: undefined }))
      .then((res) => {
        if (id && !res.status) localStorage.removeItem(STORAGE_KEY)
        setStatus(res.status ?? 'none')
        setUrl(res.url)
      })
      .catch(() => setStatus('none'))
  }, [])

  React.useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  if (!hasResume) {
    return (
      <span className={mutedBtn}>
        <Download className="w-4.5 h-4.5" />
        <span>Resume (CV) Pending</span>
      </span>
    )
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setSending(true)
    setError(null)
    const res = await requestResumeAction(new FormData(e.currentTarget))
    setSending(false)
    if (!res.success) {
      setError(res.error)
      return
    }
    localStorage.setItem(STORAGE_KEY, res.id)
    setStatus('pending')
    setOpen(false)
  }

  let button: React.ReactNode
  if (status === 'loading') {
    button = (
      <span className={mutedBtn}>
        <Loader2 className="w-4.5 h-4.5 animate-spin" />
        <span>Resume (CV)</span>
      </span>
    )
  } else if (status === 'approved' && url) {
    button = (
      <a href={url} target="_blank" rel="noopener noreferrer" className={primaryBtn}>
        <Download className="w-4.5 h-4.5" />
        <span>Download Resume (CV)</span>
      </a>
    )
  } else if (status === 'pending') {
    button = (
      <span className={mutedBtn} title="Your request is waiting for approval">
        <Clock className="w-4.5 h-4.5" />
        <span>Waiting for Approval</span>
      </span>
    )
  } else {
    button = (
      <button type="button" onClick={() => setOpen(true)} className={primaryBtn}>
        <Download className="w-4.5 h-4.5" />
        <span>Request Resume (CV)</span>
      </button>
    )
  }

  return (
    <>
      {button}
      {status === 'rejected' && (
        <p className="w-full text-xs text-muted-foreground">
          Your previous request was declined. You can send a new request with more details.
        </p>
      )}

      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="resume-request-title"
            className="w-full max-w-md p-6 rounded-3xl glass-panel border border-slate-300 dark:border-slate-800/40 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <h2 id="resume-request-title" className="text-lg font-bold text-foreground">
                  Request Resume (CV)
                </h2>
                <p className="text-xs text-muted-foreground">
                  Leave your details. The download unlocks on this browser once your request is approved.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-foreground/5 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="resume-name" className={labelCls}>
                  Your Name <span className="text-primary">*</span>
                </label>
                <input id="resume-name" name="name" required maxLength={255} autoFocus className={inputCls} placeholder="John Doe" />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="resume-email" className={labelCls}>
                  Email Address <span className="text-primary">*</span>
                </label>
                <input id="resume-email" name="email" type="email" required maxLength={255} className={inputCls} placeholder="john@company.com" />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="resume-purpose" className={labelCls}>
                  Purpose
                </label>
                <textarea id="resume-purpose" name="purpose" rows={3} maxLength={1000} className={inputCls} placeholder="e.g. Hiring for a Data Scientist role at ..." />
              </div>

              {error && <p className="text-xs font-semibold text-red-500">{error}</p>}

              <button type="submit" disabled={sending} className={`${primaryBtn} w-full justify-center disabled:opacity-60 disabled:cursor-not-allowed`}>
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span>{sending ? 'Sending...' : 'Send Request'}</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
