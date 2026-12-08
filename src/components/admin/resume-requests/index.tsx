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
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary/10 text-primary border border-primary/20 shrink-0">
              <FileCheck className="w-5 h-5" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">Resume Requests</h1>
            {pendingCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-primary/15 text-primary text-[11px] font-black">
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
            <div key={r.id} className="p-4 rounded-2xl glass-panel border border-slate-200/30 dark:border-slate-800/30 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-sm text-foreground">{r.name}</span>
                    <span className="text-[11px] text-muted-foreground font-mono">{r.email}</span>
                    <span className={cn('px-2 py-0.5 rounded-full border text-[11px] font-bold uppercase tracking-wide', STATUS_STYLE[r.status])}>
                      {r.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Requested {formatDate(r.created_at)}
                    {r.decided_at && ` · ${r.status === 'approved' ? 'Approved' : 'Rejected'} ${formatDate(r.decided_at)}`}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {r.status !== 'approved' && (
                    <button
                      onClick={() => decide(r.id, 'approved')}
                      disabled={busyId === r.id}
                      className="py-1.5 px-3 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-bold text-[11px] uppercase tracking-wide flex items-center gap-1 cursor-pointer border border-emerald-500/20 transition-all disabled:opacity-50"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>
                  )}
                  {r.status !== 'rejected' && (
                    <button
                      onClick={() => decide(r.id, 'rejected')}
                      disabled={busyId === r.id}
                      className="py-1.5 px-3 rounded-lg bg-foreground/5 hover:bg-foreground/10 text-muted-foreground hover:text-foreground font-bold text-[11px] uppercase tracking-wide flex items-center gap-1 cursor-pointer border border-foreground/10 transition-all disabled:opacity-50"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>{r.status === 'approved' ? 'Revoke' : 'Reject'}</span>
                    </button>
                  )}
                  <button
                    onClick={() => remove(r.id)}
                    disabled={busyId === r.id}
                    aria-label="Delete request"
                    className="ml-2 p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 cursor-pointer border border-red-500/10 transition-all disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {r.purpose && (
                <p className="text-sm text-foreground/90 leading-relaxed whitespace-pre-wrap break-words border-t border-slate-200/10 dark:border-slate-800/10 pt-3">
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
