import 'server-only'
import { db, unwrap } from './db'
import type { ClassRow, Role, StaffRole, Student } from '@/types'

const STUDENT_COLUMNS =
  'reg_no, name, email, department, section, year, gender, h_d, mobile_number, leetcode_contest_id'

export { STUDENT_COLUMNS }

export interface StudentActor {
  role: 'student'
  id: string
  name: string
  student: Student
}

export interface StaffActor {
  role: StaffRole
  id: string
  name: string
  staffId: number
  department: string
  /** The classes this person may see and poll. */
  classes: ClassRow[]
}

export type Actor = StudentActor | StaffActor

async function findByEmail<T extends { email: string | null }>(table: 'students' | 'staffs', columns: string, email: string) {
  // ilike ignores case; escape its wildcards so that "a_b" cannot match "axb".
  const pattern = email.replace(/[\\%_]/g, '\\$&')
  const rows = unwrap(await db().from(table).select(columns).ilike('email', pattern).limit(2)) as unknown as T[]
  return rows.find((row) => row.email?.trim().toLowerCase() === email)
}

type StaffRow = {
  id: number
  name: string
  email: string
  designation: string
  department: string | null
  section: string | null
  class_id: number | null
}

async function staffClasses(staff: StaffRow, role: StaffRole): Promise<ClassRow[]> {
  let query = db().from('classes').select('id, department, section, year')
  if (role === 'hod') {
    if (!staff.department) return []
    query = query.eq('department', staff.department)
  } else if (staff.class_id) {
    query = query.eq('id', staff.class_id)
  } else if (staff.department && staff.section) {
    query = query.eq('department', staff.department).eq('section', staff.section)
  } else {
    return []
  }
  return unwrap(await query.order('section').order('year')) as ClassRow[]
}

/** Looks a person up by email. Students win if an email is in both tables. */
export async function findActor(rawEmail: string | null | undefined): Promise<Actor | null> {
  const email = rawEmail?.trim().toLowerCase()
  if (!email || email.includes('*')) return null

  const student = await findByEmail<Student>('students', STUDENT_COLUMNS, email)
  if (student) return { role: 'student', id: student.reg_no, name: student.name, student }

  const staff = await findByEmail<StaffRow>('staffs', 'id, name, email, designation, department, section, class_id', email)
  if (!staff) return null
  const role: StaffRole = staff.designation === 'HOD' ? 'hod' : 'faculty'
  return {
    role,
    id: String(staff.id),
    name: staff.name,
    staffId: staff.id,
    department: staff.department ?? '',
    classes: await staffClasses(staff, role),
  }
}

export const dashboardPath = (role: Role) => `/${role}/dashboard`
