'use client'

import * as React from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Download, Clock, Loader2, X, FileText } from 'lucide-react'
import { requestResumeAction, getResumeAccessAction } from '@/app/admin/actions'
import type { ResumeRequestStatus } from '@/lib/types'

const STORAGE_KEY = 'resume_request_id'

const primaryBtn =
  'flex items-center gap-2 px-5 py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 hover:scale-[1.02] active:scale-[0.98] transition-all shadow-lg shadow-primary/20 text-sm cursor-pointer'
const mutedBtn =
  'flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-200/50 dark:bg-slate-800/50 text-muted-foreground font-semibold text-sm border border-slate-300/10 cursor-not-allowed'
const submitBtn =
  'w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed'
const inputCls =
  'w-full px-4 py-3 rounded-xl bg-foreground/[0.03] border border-slate-300 dark:border-white/15 text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-foreground/40 text-sm transition-colors'
const labelCls = 'text-xs font-semibold text-foreground'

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
  const [sent, setSent] = React.useState(false)
  // Portal hanya setelah mount (document belum ada saat SSR/hydration)
  const mounted = React.useSyncExternalStore(() => () => {}, () => true, () => false)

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
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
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
    setSent(true)
  }

  const openModal = () => {
    setSent(false)
    setError(null)
    setOpen(true)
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
      <button type="button" onClick={openModal} className={primaryBtn}>
        <FileText className="w-4.5 h-4.5" />
        <span>Request Resume (CV)</span>
      </button>
    )
  }

  return (
    <>
      {button}
      {status === 'rejected' && (
        <p className="w-full text-xs text-muted-foreground">
          Your previous request was declined. You can send a new one with more details.
        </p>
      )}

      {/* Portal ke body: kartu hero memakai backdrop-filter yang mengurung elemen fixed */}
      {mounted && createPortal(
        <AnimatePresence>
          {open && (
            <motion.div
              key="resume-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 bg-black/50"
              onClick={() => setOpen(false)}
            >
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="resume-request-title"
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 24 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="w-full sm:max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto p-6 sm:p-7 rounded-t-3xl sm:rounded-3xl bg-background border border-slate-200 dark:border-white/10 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <h2 id="resume-request-title" className="text-lg font-bold tracking-tight text-foreground">
                      {sent ? 'Request sent' : 'Request my resume'}
                    </h2>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {sent
                        ? "I'll review it shortly. Once approved, the download button unlocks right here on this browser."
                        : 'Tell me a bit about yourself. Once I approve, the download unlocks on this browser.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close"
                    className="-mr-1.5 -mt-1 p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-foreground/5 transition-colors cursor-pointer"
                  >
                    <X className="w-4.5 h-4.5" />
                  </button>
                </div>

                {sent ? (
                  <div className="mt-6 space-y-5">
                    <div className="flex items-center gap-3 p-4 rounded-xl bg-foreground/[0.04] border border-slate-200 dark:border-white/10 text-sm text-foreground">
                      <Clock className="w-5 h-5 shrink-0 text-muted-foreground" />
                      <span>Status: <strong className="font-semibold">Waiting for approval</strong></span>
                    </div>
                    <button type="button" onClick={() => setOpen(false)} className={submitBtn}>
                      Done
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                    <div className="space-y-1.5">
                      <label htmlFor="resume-name" className={labelCls}>Name</label>
                      <input id="resume-name" name="name" required maxLength={255} autoFocus autoComplete="name" className={inputCls} placeholder="Your full name" />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="resume-email" className={labelCls}>Email</label>
                      <input id="resume-email" name="email" type="email" required maxLength={255} autoComplete="email" className={inputCls} placeholder="you@company.com" />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="resume-purpose" className={labelCls}>
                        Purpose <span className="font-normal text-muted-foreground">(optional)</span>
                      </label>
                      <textarea id="resume-purpose" name="purpose" rows={3} maxLength={1000} className={`${inputCls} resize-none`} placeholder="e.g. Hiring for a Data Analyst role" />
                    </div>

                    {error && <p role="alert" className="text-xs font-medium text-red-500">{error}</p>}

                    <button type="submit" disabled={sending} className={`${submitBtn} mt-2`}>
                      {sending && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>{sending ? 'Sending…' : 'Send request'}</span>
                    </button>
                  </form>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  )
}
