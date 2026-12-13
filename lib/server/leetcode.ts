import 'server-only'
import { HttpError } from './http'
import type { LeetCodeResult } from '@/types'

const QUERY = `
  query studentStats($username: String!) {
    matchedUser(username: $username) {
      username
      profile { realName }
      contestBadge { name }
      problemsSolvedBeatsStats { difficulty percentage }
      submitStatsGlobal { acSubmissionNum { difficulty count } }
    }
    userContestRanking(username: $username) {
      attendedContestsCount
      rating
      globalRanking
      topPercentage
      badge { name }
    }
  }
`

export async function leetCodeStats(username: string): Promise<LeetCodeResult> {
  const response = await fetch('https://leetcode.com/graphql', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Referer: 'https://leetcode.com',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    },
    body: JSON.stringify({ query: QUERY, variables: { username } }),
    cache: 'no-store',
    signal: AbortSignal.timeout(15_000),
  }).catch(() => null)
  if (!response?.ok) throw new HttpError(502, `LeetCode did not respond properly (${response?.status ?? 'no reply'})`)

  // LeetCode reports an unknown user as an error alongside a null matchedUser.
  const { data } = await response.json()
  const user = data?.matchedUser
  if (!user) throw new HttpError(404, 'LeetCode user not found')

  const solved = (difficulty: string): number =>
    user.submitStatsGlobal?.acSubmissionNum?.find((item: any) => item.difficulty === difficulty)?.count ?? 0
  const beats = (difficulty: string): number =>
    user.problemsSolvedBeatsStats?.find((item: any) => item.difficulty === difficulty)?.percentage ?? 0
  const contest = data.userContestRanking

  return {
    username: user.username,
    realName: user.profile?.realName ?? '',
    totalSolved: solved('All'),
    easySolved: solved('Easy'),
    mediumSolved: solved('Medium'),
    hardSolved: solved('Hard'),
    easyPercentage: beats('Easy'),
    mediumPercentage: beats('Medium'),
    hardPercentage: beats('Hard'),
    rating: Math.round(contest?.rating ?? 0),
    globalRanking: contest?.globalRanking ?? 0,
    attendedContests: contest?.attendedContestsCount ?? 0,
    topPercentage: contest?.topPercentage ?? 0,
    badge: contest?.badge?.name ?? '',
    contestBadge: user.contestBadge?.name ?? '',
  }
}
