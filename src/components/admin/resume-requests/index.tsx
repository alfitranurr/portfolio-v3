'use client'

import * as React from 'react'
import { FileCheck, Check, X, Trash2, Inbox } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ResumeRequest, ResumeRequestStatus } from '@/lib/types'
import { decideResumeRequestAction, deleteResumeRequestAction } from '@/app/admin/actions'

const STATUS_STYLE: Record<ResumeRequestStatus, string> = {
  pending: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  approved: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  rejected: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20',
}

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function ResumeRequestsList({ initialRequests }: { initialRequests: ResumeRequest[] }) {
  const [requests, setRequests] = React.useState(initialRequests)
  const [busyId, setBusyId] = React.useState<string | null>(null)
  const pendingCount = requests.filter((r) => r.status === 'pending').length

  const decide = async (id: string, status: 'approved' | 'rejected') => {
    setBusyId(id)
    try {
      const res = await decideResumeRequestAction(id, status)
      if (res.success) {
        setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status, decided_at: new Date().toISOString() } : r)))
      } else {
        alert('Failed to update request.')
      }
    } finally {
      setBusyId(null)
    }
  }

  const remove = async (id: string) => {
    if (!confirm('Delete this request permanently?')) return
    setBusyId(id)
    try {
      const res = await deleteResumeRequestAction(id)
      if (res.success) setRequests((prev) => prev.filter((r) => r.id !== id))
      else alert('Failed to delete request.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="p-6 rounded-3xl glass-panel border border-slate-300 dark:border-slate-800/20 relative overflow-hidden shadow-sm">
        <div className="absolute -top-12 -right-12 w-44 h-44 bg-primary/10 rounded-full filter blur-3xl pointer-events-none" />
        <div className="space-y-1 relative">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2">
            <div className="p-2 rounded-xl bg-primary/10 text-primary border border-primary/20 shrink-0">
              <FileCheck className="w-5 h-5" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">Resume Requests</h1>
            {pendingCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-primary/15 text-primary text-[11px] font-black whitespace-nowrap">
                {pendingCount} Pending
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground pt-0.5">
            Visitors must request access before downloading your CV. Approved visitors can download it from the same browser.
          </p>
        </div>
      </div>

      {requests.length === 0 ? (
        <div className="p-12 text-center rounded-3xl border border-dashed border-slate-200/10 dark:border-slate-800/10 glass-panel space-y-3">
          <Inbox className="w-12 h-12 text-muted-foreground/30 mx-auto" />
          <h3 className="font-extrabold text-foreground text-base">No requests yet</h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">New CV download requests will appear here.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {requests.map((r) => (
            <div key={r.id} className="p-4 sm:p-5 rounded-2xl glass-panel border border-slate-200/30 dark:border-slate-800/30">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div className="w-10 h-10 rounded-full bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0 font-bold text-sm uppercase">
                    {r.name.charAt(0)}
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-foreground truncate">{r.name}</span>
                      <span className={cn('inline-flex items-center px-2 py-px rounded-full border text-[10px] font-bold uppercase tracking-wide leading-4', STATUS_STYLE[r.status])}>
                        {r.status}
                      </span>
                    </div>
                    <a href={`mailto:${r.email}`} className="block text-xs text-muted-foreground font-mono truncate hover:text-foreground transition-colors">
                      {r.email}
                    </a>
                    <p className="text-[11px] text-muted-foreground/80 pt-0.5">
                      Requested {formatDate(r.created_at)}
                      {r.decided_at && <> · {r.status === 'approved' ? 'Approved' : 'Rejected'} {formatDate(r.decided_at)}</>}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 sm:self-center pl-[52px] sm:pl-0">
                  {r.status !== 'approved' && (
                    <button
                      onClick={() => decide(r.id, 'approved')}
                      disabled={busyId === r.id}
                      className="h-8 px-3 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-semibold text-xs flex items-center gap-1.5 cursor-pointer border border-emerald-500/20 transition-colors disabled:opacity-50"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>
                  )}
                  {r.status !== 'rejected' && (
                    <button
                      onClick={() => decide(r.id, 'rejected')}
                      disabled={busyId === r.id}
                      className="h-8 px-3 rounded-lg bg-transparent hover:bg-foreground/5 text-muted-foreground hover:text-foreground font-semibold text-xs flex items-center gap-1.5 cursor-pointer border border-slate-300 dark:border-white/15 transition-colors disabled:opacity-50"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>{r.status === 'approved' ? 'Revoke' : 'Reject'}</span>
                    </button>
                  )}
                  <button
                    onClick={() => remove(r.id)}
                    disabled={busyId === r.id}
                    aria-label="Delete request"
                    title="Delete request"
                    className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/10 cursor-pointer border border-transparent hover:border-red-500/20 transition-colors disabled:opacity-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {r.purpose && (
                <p className="mt-4 ml-[52px] text-sm text-foreground/80 leading-relaxed whitespace-pre-wrap break-words border-l-2 border-foreground/15 pl-3">
                  {r.purpose}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
