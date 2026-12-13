'use client'

import { Download, Edit, Eye, Trash2, type LucideIcon } from 'lucide-react'
import { autoDeleteLabel, formatDateTime } from '@/lib/format'
import { isExpired, isScheduled, sectionLabel } from '@/lib/poll-rules'
import type { PollCategory, StaffPoll, TargetGender } from '@/types'

const CATEGORY_STYLE: Record<PollCategory, string> = {
  Attendance: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  'Problems Solved': 'bg-purple-500/20 text-purple-300 border-purple-500/40',
  'General Poll': 'bg-blue-500/20 text-blue-300 border-blue-500/40',
  Hackathon: 'bg-green-500/20 text-green-300 border-green-500/40',
  'G-Form Poll': 'bg-orange-500/20 text-orange-300 border-orange-500/40',
}

const TARGET: Record<TargetGender, { label: string; style: string }> = {
  all: { label: 'All Students', style: 'bg-slate-500/20 text-slate-300 border-slate-500/40' },
  boys: { label: 'Boys Only', style: 'bg-blue-500/20 text-blue-300 border-blue-500/40' },
  girls: { label: 'Girls Only', style: 'bg-pink-500/20 text-pink-300 border-pink-500/40' },
}

function Tag({ style, children }: { style: string; children: React.ReactNode }) {
  return <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${style}`}>{children}</span>
}

function IconButton({ icon: Icon, label, style, onClick, disabled }: { icon: LucideIcon; label: string; style: string; onClick: () => void; disabled: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={`p-2 border rounded-lg transition-colors disabled:opacity-50 ${style}`}
    >
      <Icon className="w-4 h-4" />
    </button>
  )
}

interface Props {
  poll: StaffPoll
  /** True while the poll is being exported or deleted. */
  busy: boolean
  onView: () => void
  onEdit: () => void
  onExport: () => void
  onDelete: () => void
}

export default function PollCard({ poll, busy, onView, onEdit, onExport, onDelete }: Props) {
  const target = TARGET[poll.target_gender ?? 'all']
  return (
    <article className="card flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <button onClick={onView} className="text-left text-lg font-bold text-white leading-tight hover:text-blue-300 break-words min-w-0">
          {poll.title}
        </button>
        <div className="flex gap-1 flex-shrink-0">
          <IconButton icon={Eye} label="View responses" onClick={onView} disabled={busy} style="bg-slate-600 border-slate-500 text-slate-200 hover:bg-slate-500" />
          <IconButton icon={Download} label="Export responses" onClick={onExport} disabled={busy} style="bg-green-600/20 border-green-500/30 text-green-400 hover:bg-green-600/40" />
          {poll.is_owner && (
            <>
              <IconButton icon={Edit} label="Edit poll" onClick={onEdit} disabled={busy} style="bg-blue-600/20 border-blue-500/30 text-blue-400 hover:bg-blue-600/40" />
              <IconButton icon={Trash2} label="Delete poll" onClick={onDelete} disabled={busy} style="bg-red-600/20 border-red-500/30 text-red-400 hover:bg-red-600/40" />
            </>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Tag style={CATEGORY_STYLE[poll.poll_category]}>{poll.poll_category}</Tag>
        <Tag style={target.style}>{target.label}</Tag>
        {isScheduled(poll) && <Tag style="bg-purple-500/20 text-purple-300 border-purple-500/40">Scheduled</Tag>}
        {isExpired(poll) && <Tag style="bg-red-500/20 text-red-300 border-red-500/40">Expired</Tag>}
        {poll.last_modified_at && <Tag style="bg-orange-500/20 text-orange-300 border-orange-500/40">Edited</Tag>}
      </div>

      <dl className="text-sm grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-slate-200">
        <dt className="text-slate-400">Created by</dt>
        <dd>{poll.staff_name}</dd>
        <dt className="text-slate-400">Created</dt>
        <dd>{formatDateTime(poll.created_at)}</dd>
        <dt className="text-slate-400">Sections</dt>
        <dd>{poll.classes.map((item) => sectionLabel(item, poll.classes)).join(', ')}</dd>
        {poll.scheduled_at_time && (
          <>
            <dt className="text-purple-400">Publishes</dt>
            <dd className="text-purple-300">{formatDateTime(poll.scheduled_at_time)}</dd>
          </>
        )}
        {poll.deadline_at && (
          <>
            <dt className="text-orange-400">Deadline</dt>
            <dd className="text-orange-300">{formatDateTime(poll.deadline_at)}</dd>
          </>
        )}
        <dt className="text-slate-400">Options</dt>
        <dd className="break-words min-w-0">{poll.options.join(', ')}</dd>
        {poll.link_url && (
          <>
            <dt className="text-slate-400">Link</dt>
            <dd className="text-blue-400 truncate min-w-0">{poll.link_url}</dd>
          </>
        )}
      </dl>

      <p className="mt-auto text-center text-sm font-bold text-red-400 bg-red-500/20 border border-red-500/30 rounded-lg px-3 py-1">
        {autoDeleteLabel(poll.auto_delete_at, poll.auto_delete_days)}
      </p>
    </article>
  )
}
