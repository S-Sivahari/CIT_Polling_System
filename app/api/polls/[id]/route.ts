import { parseId, readJson, requireStaff, route } from '@/lib/server/http'
import { deletePoll, updatePoll } from '@/lib/server/polls'

type Context = { params: { id: string } }

export const PATCH = route<Context>(async (request, { params }) =>
  updatePoll(await requireStaff(), parseId(params.id), await readJson(request))
)

export const DELETE = route<Context>(async (_request, { params }) =>
  deletePoll(await requireStaff(), parseId(params.id))
)
