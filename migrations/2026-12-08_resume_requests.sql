-- ====================================================
-- Migration: Resume (CV) download requests
-- Date: 2026-12-08
--
-- Why: the "Download Resume (CV)" button now asks visitors to request access first.
-- Requests land here and the admin approves/rejects them in /admin/resume-requests.
-- The visitor's browser keeps the request id (an unguessable UUID) and polls its
-- status through resume_request_status(); the CV link is only handed out once approved.
--
-- How to apply: Supabase Dashboard -> SQL Editor -> paste this file -> Run.
-- Safe to re-run (idempotent).
-- ====================================================

CREATE TABLE IF NOT EXISTS public.resume_requests (
  id UUID PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  purpose TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  decided_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS resume_requests_created_at_idx ON public.resume_requests (created_at DESC);

ALTER TABLE public.resume_requests ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public insert pending resume_requests" ON public.resume_requests;
DROP POLICY IF EXISTS "Allow admin handle resume_requests" ON public.resume_requests;
-- Visitors can only create pending requests; they can never read the table
CREATE POLICY "Allow public insert pending resume_requests" ON public.resume_requests FOR INSERT WITH CHECK (status = 'pending');
CREATE POLICY "Allow admin handle resume_requests" ON public.resume_requests FOR ALL USING (auth.role() = 'authenticated');

-- Status lookup for the visitor who holds the request id (no table SELECT needed)
CREATE OR REPLACE FUNCTION public.resume_request_status(req_id UUID)
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT status FROM public.resume_requests WHERE id = req_id;
$$;

REVOKE ALL ON FUNCTION public.resume_request_status(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.resume_request_status(UUID) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
