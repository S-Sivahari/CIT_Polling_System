import StaffDashboard from '@/components/staff/StaffDashboard'
import { requireRole } from '@/lib/server/session'

export default async function HodDashboardPage() {
  await requireRole('hod')
  return <StaffDashboard />
}
