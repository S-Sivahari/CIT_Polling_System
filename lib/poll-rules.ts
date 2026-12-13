// Poll rules shared by the browser and the server. Keep free of server-only imports.
import type { ClassRow, PollCategory, PollInput, PollRow, TargetGender } from '@/types'

export const PERMANENT = 1000
export const MAX_AUTO_DELETE_DAYS = 14
export const MIN_OPTIONS = 2
export const MAX_OPTIONS = 10
export const MAX_COMMENT_LENGTH = 1000
export const DEFAULT_ABSENT_PROMPT = 'State reason for absenteeism'

const DAY_MS = 24 * 60 * 60 * 1000

export const CATEGORIES: PollCategory[] = [
  'General Poll',
  'Hackathon',
  'G-Form Poll',
  'Attendance',
  'Problems Solved',
]

export const needsLink = (category: PollCategory) => category === 'Hackathon' || category === 'G-Form Poll'

/** Students marked absent in an attendance poll must say why. */
export const needsReason = (category: PollCategory, option: string | undefined) =>
  category === 'Attendance' && option?.trim().toLowerCase() === 'absent'

export const acceptsComment = (category: PollCategory, option: string | undefined) =>
  category === 'General Poll' || needsReason(category, option)

export function matchesGender(target: TargetGender | null, gender: string | null) {
  if (!target || target === 'all') return true
  const initial = gender?.trim().charAt(0).toUpperCase()
  return target === 'boys' ? initial === 'M' : initial === 'F'
}

const isPast = (time: string | null, now: number) => !!time && new Date(time).getTime() <= now

export const isScheduled = (poll: Pick<PollRow, 'scheduled_at_time'>, now = Date.now()) =>
  !!poll.scheduled_at_time && !isPast(poll.scheduled_at_time, now)

export const isExpired = (poll: Pick<PollRow, 'deadline_at'>, now = Date.now()) => isPast(poll.deadline_at, now)

/** Whether a student of this gender can currently see and answer the poll. */
export function isOpenTo(
  poll: Pick<PollRow, 'scheduled_at_time' | 'deadline_at' | 'auto_delete_at' | 'target_gender'>,
  gender: string | null,
  now = Date.now()
) {
  return (
    !isScheduled(poll, now) &&
    !isExpired(poll, now) &&
    !isPast(poll.auto_delete_at, now) &&
    matchesGender(poll.target_gender, gender)
  )
}

/** The auto-delete clock starts when students can first see the poll. */
export function autoDeleteAt(days: number, scheduledAt: string | null, now = Date.now()) {
  if (days === PERMANENT) return null
  const start = Math.max(now, scheduledAt ? new Date(scheduledAt).getTime() : 0)
  return new Date(start + days * DAY_MS).toISOString()
}

export function isHttpUrl(value: string) {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol)
  } catch {
    return false
  }
}

export type PollFormErrors = Partial<Record<keyof PollInput, string>>

/**
 * Checks a poll before saving. `previousDeadline` lets an edit keep a deadline that has
 * already passed. `deleteAt` is when the poll will be auto-deleted once saved.
 */
export function validatePoll(
  input: PollInput,
  {
    previousDeadline = null,
    deleteAt = autoDeleteAt(input.autoDeleteDays, input.scheduledAt),
    now = Date.now(),
  }: { previousDeadline?: string | null; deleteAt?: string | null; now?: number } = {}
): PollFormErrors {
  const errors: PollFormErrors = {}
  const time = (value: string | null) => (value ? new Date(value).getTime() : null)

  if (!input.title) errors.title = 'Poll question is required'
  else if (input.title.length > 255) errors.title = 'Poll question must be 255 characters or fewer'

  if (input.classIds.length === 0) errors.classIds = 'Please select at least one section'

  const distinct = new Set(input.options.map((option) => option.toLowerCase()))
  if (input.options.length < MIN_OPTIONS) errors.options = `At least ${MIN_OPTIONS} options are required`
  else if (input.options.length > MAX_OPTIONS) errors.options = `At most ${MAX_OPTIONS} options are allowed`
  else if (distinct.size !== input.options.length) errors.options = 'Each option must be different'

  if (needsLink(input.category) && !input.linkUrl) errors.linkUrl = 'A link is required for this poll'
  else if (input.linkUrl && !isHttpUrl(input.linkUrl)) errors.linkUrl = 'Enter a full link starting with https://'

  const deadline = time(input.deadlineAt)
  const scheduled = time(input.scheduledAt)
  const removal = time(deleteAt)
  if (deadline !== null) {
    const unchanged = deadline === time(previousDeadline)
    if (!unchanged && deadline <= now) errors.deadlineAt = 'The deadline must be in the future'
    else if (scheduled !== null && deadline <= scheduled) {
      errors.deadlineAt = 'The deadline must be after the poll is published'
    } else if (removal !== null && deadline > removal) {
      errors.deadlineAt = 'The poll would be auto-deleted before this deadline. Choose a longer auto-delete period.'
    }
  }
  return errors
}

export const classLabel = (item: ClassRow) =>
  `${item.department} ${item.section ?? ''}${item.year ? ` (Year ${item.year})` : ''}`.replace(/\s+/g, ' ').trim()

/** "A" when that is unambiguous among the given classes, otherwise "A (Year 2)". */
export function sectionLabel(item: ClassRow, all: ClassRow[]) {
  const section = item.section ?? '–'
  const ambiguous = all.some((other) => other.id !== item.id && other.section === item.section)
  return ambiguous && item.year ? `${section} (Year ${item.year})` : section
}

/** Number of responses for each option, in option order. */
export function countOptions(options: string[], responses: { option_index: number | null; response: string | null }[]) {
  const counts = options.map(() => 0)
  for (const { option_index, response } of responses) {
    const text = (response ?? '').toLowerCase()
    const index =
      option_index ??
      options.findIndex((option) => text === option.toLowerCase() || text.startsWith(`${option.toLowerCase()} - `))
    if (index in counts) counts[index] += 1
  }
  return counts
}
