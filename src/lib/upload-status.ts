'use client'

import { useSyncExternalStore } from 'react'

/**
 * Status upload global untuk admin: diisi oleh uploadImage() / profile-form,
 * ditampilkan oleh <UploadIndicator /> (pill kanan bawah + top bar).
 */
export interface UploadStatus {
  state: 'idle' | 'busy' | 'done' | 'error'
  label: string
  /** 0–1 */
  progress: number
}

const IDLE: UploadStatus = { state: 'idle', label: '', progress: 0 }
let status: UploadStatus = IDLE
const listeners = new Set<() => void>()

function set(next: UploadStatus) {
  status = next
  listeners.forEach((l) => l())
}

export function startUpload(label: string) {
  set({ state: 'busy', label, progress: 0.1 })
}

export function setUploadProgress(progress: number, label?: string) {
  if (status.state !== 'busy') return
  set({ state: 'busy', label: label ?? status.label, progress })
}

export function finishUpload(ok: boolean, label: string) {
  set({ state: ok ? 'done' : 'error', label, progress: 1 })
}

export function clearUploadStatus() {
  if (status.state !== 'busy') set(IDLE)
}

export function useUploadStatus(): UploadStatus {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => status,
    () => IDLE
  )
}
