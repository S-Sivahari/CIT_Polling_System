import { PERMANENT } from './poll-rules'

/** "Jan 15, 02:30 PM" in Indian Standard Time. */
export function formatDateTime(time: string | null) {
  if (!time) return 'Unknown'
  return new Date(time).toLocaleString('en-US', {
    timeZone: 'Asia/Kolkata',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

/** Today as dd/mm/yyyy, as used in attendance poll titles. */
export const todayLabel = () =>
  new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })

export function autoDeleteLabel(deleteAt: string | null, days: number) {
  if (days === PERMANENT || !deleteAt) return 'Auto-delete: Never'
  const minutes = Math.floor((new Date(deleteAt).getTime() - Date.now()) / 60_000)
  if (minutes <= 0) return 'Poll will be deleted soon'
  const hours = Math.floor(minutes / 60)
  if (hours >= 24) return `Auto-delete in ${Math.floor(hours / 24)}d ${hours % 24}h`
  return `Auto-delete in ${hours > 0 ? `${hours}h ` : ''}${minutes % 60}m`
}

const pad = (value: number) => String(value).padStart(2, '0')

/** Splits a timestamp into values for date and time inputs, in the viewer's time zone. */
export function toDateAndTime(time: string | null) {
  if (!time) return { date: '', time: '' }
  const value = new Date(time)
  return {
    date: `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`,
    time: `${pad(value.getHours())}:${pad(value.getMinutes())}`,
  }
}

/** The reverse of `toDateAndTime`. No date means no timestamp. */
export const fromDateAndTime = (date: string, time: string, defaultTime: string) =>
  date ? new Date(`${date}T${time || defaultTime}`).toISOString() : null

export const percent = (part: number, total: number) => (total > 0 ? Math.round((part / total) * 100) : 0)
