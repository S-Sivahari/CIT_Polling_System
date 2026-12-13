import { requireStudent, route } from '@/lib/server/http'
import { studentOverview } from '@/lib/server/polls'

export const dynamic = 'force-dynamic'

export const GET = route(async () => studentOverview(await requireStudent()))
