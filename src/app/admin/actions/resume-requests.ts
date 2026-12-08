'use server'

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/data-service'
import type { ResumeRequest, ResumeRequestStatus } from '@/lib/types'
import { hasSupabaseConfig, requireAdmin } from './_shared'

const MOCK_COOKIE = 'mock_resume_requests'
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

async function getMockRequests(): Promise<ResumeRequest[]> {
  const raw = (await cookies()).get(MOCK_COOKIE)?.value
  return raw ? JSON.parse(raw) : []
}

async function setMockRequests(list: ResumeRequest[]) {
  ;(await cookies()).set(MOCK_COOKIE, JSON.stringify(list), { path: '/' })
}

/**
 * Publik: pengunjung minta izin download CV. Id dibuat di server dan dikembalikan
 * ke browser pengunjung sebagai token untuk mengecek status (tabel tidak bisa dibaca publik).
 * shortcut: tanpa rate-limit / captcha; tambahkan kalau permintaan spam mulai masuk.
 */
export async function requestResumeAction(formData: FormData) {
  const name = String(formData.get('name') || '').trim().slice(0, 255)
  const email = String(formData.get('email') || '').trim().slice(0, 255)
  const purpose = String(formData.get('purpose') || '').trim().slice(0, 1000) || null

  if (!name || !EMAIL_RE.test(email)) {
    return { success: false as const, error: 'Please enter your name and a valid email.' }
  }

  const request: ResumeRequest = {
    id: crypto.randomUUID(),
    name,
    email,
    purpose,
    status: 'pending',
    created_at: new Date().toISOString(),
    decided_at: null,
  }

  if (!hasSupabaseConfig()) {
    await setMockRequests([request, ...(await getMockRequests())])
    return { success: true as const, id: request.id }
  }

  try {
    const supabase = await createClient()
    const { error } = await supabase
      .from('resume_requests')
      .insert([{ id: request.id, name, email, purpose }])
    if (error) throw error
    revalidatePath('/admin/resume-requests')
    return { success: true as const, id: request.id }
  } catch (err) {
    console.error('requestResumeAction error:', err)
    return { success: false as const, error: 'Failed to send request. Please try again later.' }
  }
}

/** Publik: status permintaan milik pengunjung. URL CV hanya diberikan bila sudah di-approve. */
export async function getResumeAccessAction(id: string): Promise<{ status: ResumeRequestStatus | null; url?: string }> {
  if (!UUID_RE.test(id)) return { status: null }

  let status: ResumeRequestStatus | null = null
  if (!hasSupabaseConfig()) {
    status = (await getMockRequests()).find((r) => r.id === id)?.status ?? null
  } else {
    try {
      const supabase = await createClient()
      const { data, error } = await supabase.rpc('resume_request_status', { req_id: id })
      if (error) throw error
      status = (data as ResumeRequestStatus | null) ?? null
    } catch (err) {
      console.error('getResumeAccessAction error:', err)
      return { status: null }
    }
  }

  if (status !== 'approved') return { status }
  const profile = await getProfile()
  return { status, url: profile.resume_url || undefined }
}

export async function getResumeRequestsAction(): Promise<ResumeRequest[]> {
  if (!hasSupabaseConfig()) return getMockRequests()

  try {
    const admin = await requireAdmin()
    if (!admin) throw new Error('Unauthorized')
    const { data, error } = await admin.supabase
      .from('resume_requests')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) throw error
    return data || []
  } catch (err) {
    console.error('getResumeRequestsAction error:', err)
    return []
  }
}

export async function decideResumeRequestAction(id: string, status: 'approved' | 'rejected') {
  const decided_at = new Date().toISOString()

  if (!hasSupabaseConfig()) {
    const list = await getMockRequests()
    await setMockRequests(list.map((r) => (r.id === id ? { ...r, status, decided_at } : r)))
    revalidatePath('/admin/resume-requests')
    return { success: true }
  }

  try {
    const admin = await requireAdmin()
    if (!admin) return { success: false, error: 'Unauthorized' }
    const { error } = await admin.supabase
      .from('resume_requests')
      .update({ status, decided_at })
      .eq('id', id)
    if (error) throw error
    revalidatePath('/admin/resume-requests')
    return { success: true }
  } catch (err) {
    console.error('decideResumeRequestAction error:', err)
    return { success: false, error: err instanceof Error ? err.message : String(err) }
  }
}

export async function deleteResumeRequestAction(id: string) {
  if (!hasSupabaseConfig()) {
    await setMockRequests((await getMockRequests()).filter((r) => r.id !== id))
    revalidatePath('/admin/resume-requests')
    return { success: true }
  }

  try {
    const admin = await requireAdmin()
    if (!admin) return { success: false, error: 'Unauthorized' }
    const { error } = await admin.supabase.from('resume_requests').delete().eq('id', id)
    if (error) throw error
    revalidatePath('/admin/resume-requests')
    return { success: true }
  } catch (err) {
    console.error('deleteResumeRequestAction error:', err)
    return { success: false, error: err instanceof Error ? err.message : String(err) }
  }
}
