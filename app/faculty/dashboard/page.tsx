import StaffDashboard from '@/components/staff/StaffDashboard'
import { requireRole } from '@/lib/server/session'

export default async function FacultyDashboardPage() {
  await requireRole('faculty')
  return <StaffDashboard />
}
