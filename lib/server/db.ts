import 'server-only'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let client: SupabaseClient | undefined

/**
 * Supabase client using the service role key, which bypasses row level security.
 * Every caller must check who is asking first (see `actor.ts`).
 */
export function db() {
  if (!client) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !key) {
      throw new Error('Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local')
    }
    client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      // Next.js caches fetch by default; poll data must always be fresh.
      global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) },
    })
  }
  return client
}

type Result<T> = { data: T | null; error: { message: string } | null }

/** Returns the data of a query, or throws if the query failed. */
export function unwrap<T>({ data, error }: Result<T>): T {
  if (error) throw new Error(`Database error: ${error.message}`)
  return data as T
}

const PAGE_SIZE = 1000

/** Supabase returns at most 1000 rows per request, so read long lists page by page. */
export async function fetchAll<T>(page: (from: number, to: number) => PromiseLike<Result<T[]>>): Promise<T[]> {
  const rows: T[] = []
  for (;;) {
    const batch = unwrap(await page(rows.length, rows.length + PAGE_SIZE - 1))
    rows.push(...batch)
    if (batch.length < PAGE_SIZE) return rows
  }
}
