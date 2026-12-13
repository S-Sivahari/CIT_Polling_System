'use client'

import { useMemo, useState } from 'react'
import { Download, Eye } from 'lucide-react'
import SectionPicker from './SectionPicker'
import Table from './Table'
import { EmptyState, FadeIn, RefreshButton, Spinner } from '@/components/ui'
import { LIVE_REFRESH_MS, useApi } from '@/lib/api'
import { formatDateTime, percent } from '@/lib/format'
import { countOptions } from '@/lib/poll-rules'
import type { PollResults, StaffPoll } from '@/types'

interface Props {
  polls: StaffPoll[]
  pollId: number | null
  onSelect: (pollId: number | null) => void
  onExport: (poll: StaffPoll, results: PollResults) => void
}

export default function ResponsesTab({ polls, pollId, onSelect, onExport }: Props) {
  const poll = polls.find((item) => item.id === pollId)
  return (
    <FadeIn>
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h2 className="text-2xl font-bold text-white">Poll Responses</h2>
        {polls.length > 0 && (
          <select
            aria-label="Poll"
            value={poll?.id ?? ''}
            onChange={(event) => onSelect(Number(event.target.value) || null)}
            className="input-field max-w-md"
          >
            <option value="">Choose a poll...</option>
            {polls.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title} ({formatDateTime(item.created_at)})
              </option>
            ))}
          </select>
        )}
      </div>
      {poll ? (
        <Results key={poll.id} poll={poll} onExport={onExport} />
      ) : (
        <EmptyState icon={Eye} title="Select a poll to view responses">
          Choose a poll above, or open one from the Polls tab.
        </EmptyState>
      )}
    </FadeIn>
  )
}

function Results({ poll, onExport }: { poll: StaffPoll; onExport: Props['onExport'] }) {
  const { data, error, refresh } = useApi<PollResults>(`/api/polls/${poll.id}/results`, LIVE_REFRESH_MS)
  const [classId, setClassId] = useState<number | null>(null)

  const all = useMemo(() => {
    const responses = new Map(data?.responses.map((response) => [response.student_reg_no, response]))
    return (data?.students ?? []).map((student) => ({ student, response: responses.get(student.reg_no) }))
  }, [data])

  if (!data) {
    return error ? (
      <p role="alert" className="card text-red-300">
        {error}
      </p>
    ) : (
      <Spinner className="w-12 h-12 mx-auto my-12" />
    )
  }

  const inClass = (id: number | null) => all.filter(({ student }) => id === null || student.class_id === id)
  const visible = inClass(classId)
  const answered = visible.flatMap(({ student, response }) => (response ? [{ student, response }] : []))
  const missing = visible.filter(({ response }) => !response)
  const counts = countOptions(poll.options, answered.map(({ response }) => response))

  return (
    <>
      {poll.classes.length > 1 && (
        <SectionPicker
          classes={poll.classes}
          value={classId}
          onChange={setClassId}
          count={(id) => {
            const rows = inClass(id)
            return `${rows.filter(({ response }) => response).length}/${rows.length}`
          }}
        />
      )}

      <div className="card space-y-6">
        <div className="flex flex-wrap justify-between items-center gap-4">
          <h3 className="text-lg font-semibold text-white break-words min-w-0">{poll.title}</h3>
          <div className="flex gap-3">
            <RefreshButton onRefresh={refresh} />
            <button
              onClick={() =>
                onExport(poll, {
                  students: visible.map(({ student }) => student),
                  responses: answered.map(({ response }) => response),
                })
              }
              className="btn-secondary flex items-center space-x-2"
            >
              <Download className="w-4 h-4" />
              <span>Export</span>
            </button>
          </div>
        </div>

        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Responded', value: answered.length, style: 'text-green-400' },
            { label: 'Not Responded', value: missing.length, style: 'text-red-400' },
            { label: 'Total', value: visible.length, style: 'text-white' },
            { label: 'Rate', value: `${percent(answered.length, visible.length)}%`, style: 'text-blue-400' },
          ].map(({ label, value, style }) => (
            <div key={label} className="bg-slate-700/50 rounded-lg border border-slate-600 p-3 text-center">
              <dt className="text-sm text-slate-300">{label}</dt>
              <dd className={`text-2xl font-bold ${style}`}>{value}</dd>
            </div>
          ))}
        </dl>

        <ul className="flex flex-wrap gap-3">
          {poll.options.map((option, index) => (
            <li key={index} className="px-3 py-2 bg-slate-700/50 rounded-lg border border-slate-600 text-sm text-slate-200">
              {option} <span className="ml-2 text-blue-400 font-semibold">{counts[index]}</span>
            </li>
          ))}
        </ul>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="min-w-0">
            <h4 className="font-medium text-white mb-3">Responded ({answered.length})</h4>
            <Table
              rows={answered}
              rowKey={({ student }) => student.reg_no}
              headerStyle="from-blue-600/90 via-purple-600/90 to-indigo-600/90"
              empty="No responses yet"
              columns={[
                { header: 'Student', cell: ({ student }) => student.name, className: 'text-white font-medium' },
                { header: 'Response', cell: ({ response }) => response.response, className: 'text-slate-200 break-words' },
                { header: 'Time', cell: ({ response }) => formatDateTime(response.responded_at), className: 'text-emerald-300' },
              ]}
            />
          </div>
          <div className="min-w-0">
            <h4 className="font-medium text-white mb-3">Not Responded ({missing.length})</h4>
            <Table
              rows={missing}
              rowKey={({ student }) => student.reg_no}
              headerStyle="from-rose-600/90 via-pink-600/90 to-red-600/90"
              empty="Everyone has responded"
              columns={[
                { header: 'Student', cell: ({ student }) => student.name, className: 'text-white font-medium' },
                { header: 'Registration No', cell: ({ student }) => student.reg_no, className: 'font-mono text-blue-300' },
                { header: 'Email', cell: ({ student }) => student.email, className: 'text-slate-300 break-all' },
              ]}
            />
          </div>
        </div>
      </div>
    </>
  )
}
