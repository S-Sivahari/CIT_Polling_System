import { requireStaff, route } from '@/lib/server/http'
import { staffOverview } from '@/lib/server/polls'

export const dynamic = 'force-dynamic'

export const GET = route(async () => staffOverview(await requireStaff()))
