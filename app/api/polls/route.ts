import { readJson, requireStaff, route } from '@/lib/server/http'
import { createPoll, staffPolls } from '@/lib/server/polls'

export const dynamic = 'force-dynamic'

export const GET = route(async () => staffPolls(await requireStaff()))

export const POST = route(async (request) => createPoll(await requireStaff(), await readJson(request)))
