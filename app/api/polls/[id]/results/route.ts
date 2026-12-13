import { parseId, requireStaff, route } from '@/lib/server/http'
import { pollResults } from '@/lib/server/polls'

export const dynamic = 'force-dynamic'

export const GET = route<{ params: { id: string } }>(async (_request, { params }) =>
  pollResults(await requireStaff(), parseId(params.id))
)
