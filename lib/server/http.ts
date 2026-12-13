import 'server-only'
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { findActor, type Actor, type StaffActor, type StudentActor } from './people'

/** An error whose message is safe to show to the user. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message)
  }
}

/**
 * Loads the signed-in person from the database on every request, so removing someone
 * or moving them to another class takes effect straight away.
 */
async function currentActor(): Promise<Actor> {
  const session = await getServerSession(authOptions)
  if (!session?.user?.email) throw new HttpError(401, 'Please sign in again')
  const actor = await findActor(session.user.email)
  if (!actor) throw new HttpError(403, 'Your account is no longer registered')
  return actor
}

export async function requireStudent(): Promise<StudentActor> {
  const actor = await currentActor()
  if (actor.role !== 'student') throw new HttpError(403, 'Only students can do this')
  return actor
}

export async function requireStaff(): Promise<StaffActor> {
  const actor = await currentActor()
  if (actor.role === 'student') throw new HttpError(403, 'Only staff can do this')
  return actor
}

/** Wraps a route so thrown errors become JSON responses. */
export function route<Context>(handler: (request: Request, context: Context) => Promise<unknown>) {
  return async (request: Request, context: Context) => {
    try {
      return NextResponse.json((await handler(request, context)) ?? { ok: true })
    } catch (error) {
      if (error instanceof HttpError) {
        return NextResponse.json({ error: error.message }, { status: error.status })
      }
      console.error(`${request.method} ${new URL(request.url).pathname} failed:`, error)
      return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 })
    }
  }
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  const body = await request.json().catch(() => null)
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new HttpError(400, 'Invalid request')
  return body as Record<string, unknown>
}

export function parseId(value: string) {
  const id = Number(value)
  if (!Number.isInteger(id) || id <= 0 || id > 2147483647) throw new HttpError(404, 'Poll not found')
  return id
}
