import { HttpError, readJson, requireStaff, route } from '@/lib/server/http'
import { leetCodeStats } from '@/lib/server/leetcode'

export const POST = route(async (request) => {
  await requireStaff()
  const { username } = await readJson(request)
  if (typeof username !== 'string' || !/^[\w.-]{1,50}$/.test(username)) {
    throw new HttpError(400, 'Invalid LeetCode username')
  }
  return leetCodeStats(username)
})
