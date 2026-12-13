'use client'

import { useEffect, useRef, useState } from 'react'
import { Download, RefreshCw } from 'lucide-react'
import toast from 'react-hot-toast'
import Table from './Table'
import { Modal } from '@/components/ui'
import { api, errorMessage } from '@/lib/api'
import { exportLeetCode } from '@/lib/export'
import type { ClassStudent, LeetCodeResult } from '@/types'

// LeetCode blocks clients that send requests too quickly.
const DELAY_MS = 500

type Row = { student: ClassStudent; stats?: LeetCodeResult; error?: string }

export default function LeetCodeDialog({ title, students, onClose }: { title: string; students: ClassStudent[]; onClose: () => void }) {
  const [rows, setRows] = useState<Row[]>([])
  const [isFetching, setIsFetching] = useState(false)
  const [query, setQuery] = useState('')
  const cancelled = useRef(false)

  useEffect(() => {
    cancelled.current = false
    return () => {
      cancelled.current = true
    }
  }, [])

  const fetchAll = async () => {
    setRows([])
    setIsFetching(true)
    for (const student of students) {
      if (cancelled.current) return
      const username = student.leetcode_contest_id?.trim()
      let row: Row = { student, error: 'No LeetCode ID' }
      if (username) {
        try {
          row = { student, stats: await api<LeetCodeResult>('/api/leetcode', 'POST', { username }) }
        } catch (error) {
          row = { student, error: errorMessage(error) }
        }
        await new Promise((resolve) => setTimeout(resolve, DELAY_MS))
      }
      setRows((previous) => [...previous, row])
    }
    setIsFetching(false)
  }

  const fetched = rows.flatMap(({ student, stats }) => (stats ? [{ student, stats }] : []))
  const search = query.trim().toLowerCase()
  const visible = rows.filter(({ student }) =>
    [student.name, student.reg_no, student.leetcode_contest_id].some((value) => value?.toLowerCase().includes(search))
  )
  const progress = students.length ? Math.round((rows.length / students.length) * 100) : 0

  return (
    <Modal title={`LeetCode Data – ${title}`} onClose={onClose} size="max-w-7xl">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={fetchAll} disabled={isFetching || students.length === 0} className="btn-primary flex items-center space-x-2 disabled:opacity-50">
            <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
            <span>{isFetching ? `Fetching... ${progress}%` : 'Start Fetching'}</span>
          </button>
          <button
            onClick={() => exportLeetCode(`LeetCode Data ${title}`, fetched).catch(() => toast.error('Could not create the Excel file'))}
            disabled={isFetching || fetched.length === 0}
            className="btn-accent flex items-center space-x-2 disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>Download Excel</span>
          </button>
          <input
            type="search"
            aria-label="Search students"
            placeholder="Search by name, registration number or username"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="input-field max-w-sm"
          />
          <span className="text-sm text-slate-400">
            {students.length} students • {fetched.length} fetched • {rows.length - fetched.length} failed
          </span>
        </div>
        <div className="w-full bg-slate-700 rounded-full h-2">
          <div className="bg-gradient-to-r from-primary-500 to-accent-500 h-2 rounded-full transition-all" style={{ width: `${progress}%` }} />
        </div>
        <Table
          rows={visible}
          rowKey={({ student }) => student.reg_no}
          headerStyle="from-violet-600/90 via-purple-600/90 to-fuchsia-600/90"
          empty={rows.length ? 'No matches' : 'Click "Start Fetching" to load LeetCode data. Closing this window stops it.'}
          columns={[
            { header: 'Student', cell: ({ student }) => `${student.name} (${student.reg_no})`, className: 'text-white' },
            { header: 'LeetCode', cell: ({ student }) => student.leetcode_contest_id || 'N/A', className: 'font-mono text-slate-300' },
            { header: 'Total', cell: ({ stats }) => stats?.totalSolved ?? '–' },
            { header: 'Easy', cell: ({ stats }) => stats?.easySolved ?? '–', className: 'text-green-400' },
            { header: 'Medium', cell: ({ stats }) => stats?.mediumSolved ?? '–', className: 'text-yellow-400' },
            { header: 'Hard', cell: ({ stats }) => stats?.hardSolved ?? '–', className: 'text-red-400' },
            { header: 'Rating', cell: ({ stats }) => stats?.rating || '–' },
            { header: 'Contests', cell: ({ stats }) => stats?.attendedContests ?? '–' },
            {
              header: 'Status',
              cell: ({ error }) => <span className={error ? 'text-red-400' : 'text-green-400'}>{error ?? 'Success'}</span>,
            },
          ]}
        />
      </div>
    </Modal>
  )
}
