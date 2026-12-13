import 'server-only'
import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import { dashboardPath } from '@/lib/server/people'
import type { Role } from '@/types'

/** Sends the visitor to their own dashboard, if they are signed in. */
export async function redirectIfSignedIn() {
  const session = await getServerSession(authOptions)
  if (session?.user.role) redirect(dashboardPath(session.user.role))
}

/** Call at the top of a dashboard page. The API routes do the real access checks. */
export async function requireRole(role: Role) {
  const session = await getServerSession(authOptions)
  if (!session?.user.role) redirect('/login')
  if (session.user.role !== role) redirect(dashboardPath(session.user.role))
}
