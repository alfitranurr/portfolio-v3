import * as React from 'react'
import { getResumeRequestsAction } from '@/app/admin/actions'
import { ResumeRequestsList } from '@/components/admin/resume-requests'

export const dynamic = 'force-dynamic'

export default async function ResumeRequestsPage() {
  const requests = await getResumeRequestsAction()

  return (
    <div className="w-full">
      <ResumeRequestsList initialRequests={requests} />
    </div>
  )
}
