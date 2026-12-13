import StudentDashboard from '@/components/student/StudentDashboard'
import { requireRole } from '@/lib/server/session'

export default async function StudentDashboardPage() {
  await requireRole('student')
  return <StudentDashboard />
}
