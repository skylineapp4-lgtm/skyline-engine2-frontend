'use client'

import { useParams } from 'next/navigation'
import { CaseDetail } from '@/components/shared/case-detail'

export default function EmployeeCaseDetailPage() {
  const params = useParams<{ id: string }>()
  return <CaseDetail caseId={params.id} mode="employee" />
}
