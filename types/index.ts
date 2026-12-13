export type Role = 'student' | 'faculty' | 'hod'
export type StaffRole = Exclude<Role, 'student'>
export type PollCategory = 'General Poll' | 'Hackathon' | 'G-Form Poll' | 'Attendance' | 'Problems Solved'
export type ContestType = 'weekly' | 'biweekly'
export type TargetGender = 'all' | 'boys' | 'girls'

export interface ClassRow {
  id: number
  department: string
  section: string | null
  year: number | null
}

export interface Student {
  reg_no: string
  name: string
  email: string
  department: string
  section: string
  year: number | null
  gender: string | null
  h_d: string | null
  mobile_number: number | null
  leetcode_contest_id: string | null
}

/** A student as staff see them: tagged with the class they belong to. */
export interface ClassStudent extends Student {
  class_id: number
}

/** The fields of a poll that everyone who can see it may read. */
export interface PollFields {
  title: string
  options: string[]
  poll_category: PollCategory
  contest_type: ContestType | null
  custom_question: string | null
  link_url: string | null
  created_at: string
  last_modified_at: string | null
  deadline_at: string | null
}

export interface PollRow extends PollFields {
  id: number
  staff_id: number
  class_id: number
  group_id: string | null
  target_gender: TargetGender | null
  scheduled_at_time: string | null
  auto_delete_days: number
  auto_delete_at: string | null
}

/** One poll on a staff dashboard. Covers every section it was sent to. */
export interface StaffPoll extends Omit<PollRow, 'class_id' | 'group_id'> {
  staff_name: string
  classes: ClassRow[]
  /** True when the signed-in user created it, so may edit or delete it. */
  is_owner: boolean
}

export interface StudentPoll extends PollFields {
  id: number
  staff_name: string
}

export interface PollResponse {
  id: number
  poll_id: number
  student_reg_no: string
  response: string | null
  option_index: number | null
  responded_at: string | null
}

export interface StaffOverview {
  staff: { id: number; name: string; role: StaffRole; department: string }
  classes: ClassRow[]
  students: ClassStudent[]
}

export interface PollResults {
  /** Everyone the poll was aimed at, whether or not they answered. */
  students: ClassStudent[]
  responses: PollResponse[]
}

export interface StudentOverview {
  student: Pick<Student, 'reg_no' | 'name' | 'department' | 'section'>
  polls: StudentPoll[]
  responses: PollResponse[]
}

/** What the poll form sends when creating or editing. */
export interface PollInput {
  classIds: number[]
  title: string
  category: PollCategory
  contestType: ContestType | null
  customQuestion: string | null
  options: string[]
  linkUrl: string | null
  targetGender: TargetGender
  deadlineAt: string | null
  scheduledAt: string | null
  autoDeleteDays: number
}

export interface LeetCodeResult {
  username: string
  realName: string
  totalSolved: number
  easySolved: number
  mediumSolved: number
  hardSolved: number
  easyPercentage: number
  mediumPercentage: number
  hardPercentage: number
  rating: number
  globalRanking: number
  attendedContests: number
  topPercentage: number
  badge: string
  contestBadge: string
}
