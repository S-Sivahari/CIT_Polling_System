import 'server-only'
import { randomUUID } from 'crypto'
import { db, fetchAll, unwrap } from './db'
import { HttpError } from './http'
import { STUDENT_COLUMNS, type StaffActor, type StudentActor } from './people'
import {
  CATEGORIES,
  MAX_AUTO_DELETE_DAYS,
  MAX_COMMENT_LENGTH,
  PERMANENT,
  acceptsComment,
  autoDeleteAt,
  isOpenTo,
  matchesGender,
  needsReason,
  validatePoll,
} from '@/lib/poll-rules'
import type {
  ClassRow,
  ClassStudent,
  PollCategory,
  PollInput,
  PollResponse,
  PollResults,
  PollRow,
  StaffOverview,
  StaffPoll,
  Student,
  StudentOverview,
} from '@/types'

const POLL_COLUMNS =
  'id, staff_id, class_id, group_id, title, options, poll_category, contest_type, custom_question, link_url, ' +
  'target_gender, created_at, last_modified_at, deadline_at, scheduled_at_time, auto_delete_days, auto_delete_at'
const RESPONSE_COLUMNS = 'id, poll_id, student_reg_no, response, option_index, responded_at'

type PollWithStaff = PollRow & { staffs: { name: string } | null }

const inClass = (student: Student, item: ClassRow) =>
  student.department === item.department &&
  student.section === item.section &&
  (student.year === item.year || student.year === null || item.year === null)

async function studentsIn(classes: ClassRow[]): Promise<ClassStudent[]> {
  const departments = Array.from(new Set(classes.map((item) => item.department)))
  const sections = Array.from(new Set(classes.flatMap((item) => item.section ?? [])))
  if (departments.length === 0 || sections.length === 0) return []
  const students = await fetchAll<Student>((from, to) =>
    db()
      .from('students')
      .select(STUDENT_COLUMNS)
      .in('department', departments)
      .in('section', sections)
      .order('reg_no')
      .range(from, to)
  )
  return students.flatMap((student) => {
    const match = classes.find((item) => inClass(student, item))
    return match ? [{ ...student, class_id: match.id }] : []
  })
}

// Staff ----------------------------------------------------------------------

export async function staffOverview(actor: StaffActor): Promise<StaffOverview> {
  return {
    staff: { id: actor.staffId, name: actor.name, role: actor.role, department: actor.department },
    classes: actor.classes,
    students: await studentsIn(actor.classes),
  }
}

const classIds = (actor: StaffActor) => actor.classes.map((item) => item.id)

/** Polls for the classes this person looks after, with multi-section polls merged into one. */
export async function staffPolls(actor: StaffActor): Promise<StaffPoll[]> {
  if (actor.classes.length === 0) return []
  unwrap(await db().from('polls').delete().lt('auto_delete_at', new Date().toISOString()))

  const rows = await fetchAll<PollWithStaff>((from, to) =>
    db()
      .from('polls')
      .select(`${POLL_COLUMNS}, staffs(name)`)
      .in('class_id', classIds(actor))
      .order('created_at', { ascending: false })
      .order('id')
      .range(from, to)
      .returns<PollWithStaff[]>()
  )

  const groups = new Map<string, StaffPoll>()
  for (const { staffs, class_id, group_id, ...poll } of rows) {
    const item = actor.classes.find((candidate) => candidate.id === class_id)!
    const key = group_id ?? `poll-${poll.id}`
    const group = groups.get(key)
    if (group) group.classes.push(item)
    else {
      groups.set(key, {
        ...poll,
        staff_name: staffs?.name ?? 'Unknown',
        classes: [item],
        is_owner: poll.staff_id === actor.staffId,
      })
    }
  }
  return Array.from(groups.values())
}

async function findPoll(id: number): Promise<PollRow> {
  const poll = unwrap(await db().from('polls').select(POLL_COLUMNS).eq('id', id).maybeSingle()) as PollRow | null
  if (!poll) throw new HttpError(404, 'Poll not found. It may have been deleted.')
  return poll
}

/** Every row of a multi-section poll, or just the poll itself. */
async function pollGroup(poll: PollRow): Promise<PollRow[]> {
  if (!poll.group_id) return [poll]
  return unwrap(await db().from('polls').select(POLL_COLUMNS).eq('group_id', poll.group_id)) as unknown as PollRow[]
}

export async function pollResults(actor: StaffActor, id: number): Promise<PollResults> {
  const allowed = new Set(classIds(actor))
  const poll = await findPoll(id)
  if (!allowed.has(poll.class_id)) throw new HttpError(404, 'Poll not found')

  const rows = (await pollGroup(poll)).filter((row) => allowed.has(row.class_id))
  const classes = actor.classes.filter((item) => rows.some((row) => row.class_id === item.id))
  const [students, responses] = await Promise.all([
    studentsIn(classes),
    fetchAll<PollResponse>((from, to) =>
      db()
        .from('poll_responses')
        .select(RESPONSE_COLUMNS)
        .in('poll_id', rows.map((row) => row.id))
        .order('id')
        .range(from, to)
    ),
  ])
  const targeted = students.filter((student) => matchesGender(poll.target_gender, student.gender))
  const regNos = new Set(targeted.map((student) => student.reg_no))
  return { students: targeted, responses: responses.filter((item) => regNos.has(item.student_reg_no)) }
}

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

function timestamp(value: unknown, name: string) {
  if (value === null || value === undefined || value === '') return null
  const date = new Date(typeof value === 'string' ? value : NaN)
  if (Number.isNaN(date.getTime())) throw new HttpError(400, `Invalid ${name}`)
  return date.toISOString()
}

function parsePollInput(body: Record<string, unknown>): PollInput {
  const category = body.category as PollCategory
  if (!CATEGORIES.includes(category)) throw new HttpError(400, 'Invalid poll category')
  const days = Number(body.autoDeleteDays)
  if (days !== PERMANENT && !(Number.isInteger(days) && days >= 1 && days <= MAX_AUTO_DELETE_DAYS)) {
    throw new HttpError(400, 'Invalid auto-delete period')
  }
  const isAttendance = category === 'Attendance'
  return {
    classIds: Array.isArray(body.classIds) ? Array.from(new Set(body.classIds.map(Number))) : [],
    title: text(body.title),
    category,
    contestType: isAttendance && (body.contestType === 'weekly' || body.contestType === 'biweekly') ? body.contestType : null,
    customQuestion: isAttendance ? text(body.customQuestion).slice(0, 255) || null : null,
    options: Array.isArray(body.options) ? body.options.map(text).filter(Boolean) : [],
    linkUrl: text(body.linkUrl) || null,
    targetGender: body.targetGender === 'boys' || body.targetGender === 'girls' ? body.targetGender : 'all',
    deadlineAt: timestamp(body.deadlineAt, 'deadline'),
    scheduledAt: timestamp(body.scheduledAt, 'publish time'),
    autoDeleteDays: days,
  }
}

function assertValid(...args: Parameters<typeof validatePoll>) {
  const [message] = Object.values(validatePoll(...args))
  if (message) throw new HttpError(400, message)
}

const pollColumns = (input: PollInput, deleteAt: string | null) => ({
  title: input.title,
  options: input.options,
  poll_category: input.category,
  contest_type: input.contestType,
  custom_question: input.customQuestion,
  link_url: input.linkUrl,
  target_gender: input.targetGender,
  deadline_at: input.deadlineAt,
  scheduled_at_time: input.scheduledAt,
  auto_delete_days: input.autoDeleteDays,
  auto_delete_at: deleteAt,
})

export async function createPoll(actor: StaffActor, body: Record<string, unknown>) {
  const input = parsePollInput(body)
  const deleteAt = autoDeleteAt(input.autoDeleteDays, input.scheduledAt)
  assertValid(input, { deleteAt })
  const allowed = new Set(classIds(actor))
  if (!input.classIds.every((id) => allowed.has(id))) {
    throw new HttpError(403, 'You can only create polls for your own sections')
  }
  // One insert for all sections, so the poll is created for every section or none.
  const groupId = randomUUID()
  unwrap(
    await db()
      .from('polls')
      .insert(
        input.classIds.map((classId) => ({
          ...pollColumns(input, deleteAt),
          poll_type: 'options',
          staff_id: actor.staffId,
          class_id: classId,
          group_id: groupId,
        }))
      )
  )
}

async function ownPollGroup(actor: StaffActor, id: number) {
  const poll = await findPoll(id)
  if (poll.staff_id !== actor.staffId) throw new HttpError(403, 'Only the person who created this poll can change it')
  return { poll, rows: await pollGroup(poll) }
}

const sameTime = (a: string | null, b: string | null) =>
  a === b || (!!a && !!b && new Date(a).getTime() === new Date(b).getTime())

export async function updatePoll(actor: StaffActor, id: number, body: Record<string, unknown>) {
  const { poll, rows } = await ownPollGroup(actor, id)
  const ids = rows.map((row) => row.id)
  const input = { ...parsePollInput(body), classIds: rows.map((row) => row.class_id) }

  // Fixing a typo should not extend the poll's life: only restart the clock if it was changed.
  const keepClock =
    input.autoDeleteDays === poll.auto_delete_days && sameTime(input.scheduledAt, poll.scheduled_at_time)
  const deleteAt = keepClock ? poll.auto_delete_at : autoDeleteAt(input.autoDeleteDays, input.scheduledAt)
  assertValid(input, { previousDeadline: poll.deadline_at, deleteAt })

  // Responses point at options by position, so answered options must stay where they are.
  if (!poll.options.every((option, index) => input.options[index] === option)) {
    const answered = unwrap(await db().from('poll_responses').select('id').in('poll_id', ids).limit(1))
    if (answered.length > 0) {
      throw new HttpError(409, 'Students have already answered, so existing options cannot be changed. You can add new ones at the end.')
    }
  }
  unwrap(
    await db()
      .from('polls')
      .update({ ...pollColumns(input, deleteAt), last_modified_at: new Date().toISOString() })
      .in('id', ids)
  )
}

export async function deletePoll(actor: StaffActor, id: number) {
  const { rows } = await ownPollGroup(actor, id)
  unwrap(await db().from('polls').delete().in('id', rows.map((row) => row.id)))
}

// Students -------------------------------------------------------------------

async function classesOf(student: Student): Promise<ClassRow[]> {
  const classes = unwrap(
    await db()
      .from('classes')
      .select('id, department, section, year')
      .eq('department', student.department)
      .eq('section', student.section)
  ) as ClassRow[]
  return classes.filter((item) => inClass(student, item))
}

export async function studentOverview({ student }: StudentActor): Promise<StudentOverview> {
  const classes = await classesOf(student)
  const rows = classes.length
    ? await fetchAll<PollWithStaff>((from, to) =>
        db()
          .from('polls')
          .select(`${POLL_COLUMNS}, staffs(name)`)
          .in('class_id', classes.map((item) => item.id))
          .order('created_at', { ascending: false })
          .order('id')
          .range(from, to)
          .returns<PollWithStaff[]>()
      )
    : []
  const open = rows.filter((poll) => isOpenTo(poll, student.gender))
  const responses = open.length
    ? (unwrap(
        await db()
          .from('poll_responses')
          .select(RESPONSE_COLUMNS)
          .eq('student_reg_no', student.reg_no)
          .in('poll_id', open.map((poll) => poll.id))
      ) as PollResponse[])
    : []

  const { reg_no, name, department, section } = student
  return {
    student: { reg_no, name, department, section },
    polls: open.map((poll) => ({
      id: poll.id,
      title: poll.title,
      options: poll.options,
      poll_category: poll.poll_category,
      contest_type: poll.contest_type,
      custom_question: poll.custom_question,
      link_url: poll.link_url,
      created_at: poll.scheduled_at_time ?? poll.created_at,
      last_modified_at: poll.last_modified_at,
      deadline_at: poll.deadline_at,
      staff_name: poll.staffs?.name ?? 'Unknown',
    })),
    responses,
  }
}

/** Saves a student's answer, replacing any earlier one. */
export async function respond({ student }: StudentActor, pollId: number, body: Record<string, unknown>) {
  const poll = await findPoll(pollId)
  const classes = await classesOf(student)
  if (!classes.some((item) => item.id === poll.class_id) || !isOpenTo(poll, student.gender)) {
    throw new HttpError(403, 'This poll is closed or not meant for you')
  }
  const { optionIndex } = body
  if (typeof optionIndex !== 'number' || !Number.isInteger(optionIndex) || !(optionIndex in poll.options)) {
    throw new HttpError(400, 'Please select an option')
  }
  const option = poll.options[optionIndex]
  const comment = acceptsComment(poll.poll_category, option) ? text(body.comment) : ''
  if (needsReason(poll.poll_category, option) && !comment) {
    throw new HttpError(400, 'Please provide a reason for absenteeism')
  }
  if (comment.length > MAX_COMMENT_LENGTH) {
    throw new HttpError(400, `Please keep your text under ${MAX_COMMENT_LENGTH} characters`)
  }
  unwrap(
    await db()
      .from('poll_responses')
      .upsert(
        {
          poll_id: poll.id,
          student_reg_no: student.reg_no,
          option_index: optionIndex,
          response: comment ? `${option} - ${comment}` : option,
          responded_at: new Date().toISOString(),
        },
        { onConflict: 'poll_id,student_reg_no' }
      )
  )
}
