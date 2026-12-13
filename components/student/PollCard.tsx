'use client'

import { useState } from 'react'
import { Calendar, CheckCircle, Clock, Edit, ExternalLink, User } from 'lucide-react'
import ResponseForm from './ResponseForm'
import { formatDateTime } from '@/lib/format'
import { isHttpUrl } from '@/lib/poll-rules'
import type { PollResponse, StudentPoll } from '@/types'

interface Props {
  poll: StudentPoll
  response?: PollResponse
  onSaved: () => Promise<void>
}

export default function PollCard({ poll, response, onSaved }: Props) {
  const [isEditing, setIsEditing] = useState(false)
  const StatusIcon = response ? CheckCircle : Clock

  return (
    <article className="card">
      <div className="flex flex-col sm:flex-row justify-between items-start gap-3">
        <div className="flex-1">
          <h3 className="mobile-text-lg font-semibold text-white mb-3">
            {poll.title}
            {poll.last_modified_at && (
              <span className="ml-2 text-xs bg-orange-500/20 text-orange-300 px-2 py-1 rounded-full border border-orange-500/40">
                edited
              </span>
            )}
          </h3>
          <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs sm:text-sm text-slate-400">
            <span className="flex items-center space-x-1">
              <User className="w-4 h-4" />
              <span>{poll.staff_name}</span>
            </span>
            <span className="flex items-center space-x-1">
              <Calendar className="w-4 h-4" />
              <span>{formatDateTime(poll.created_at)}</span>
            </span>
            {poll.deadline_at && (
              <span className="flex items-center space-x-1 text-orange-400">
                <Clock className="w-4 h-4" />
                <span>Due: {formatDateTime(poll.deadline_at)}</span>
              </span>
            )}
          </div>
        </div>
        <span
          className={`flex items-center space-x-2 px-3 py-1 rounded-full border text-xs sm:text-sm font-medium ${
            response
              ? 'text-green-400 bg-green-500/20 border-green-500/30'
              : 'text-orange-400 bg-orange-500/20 border-orange-500/30'
          }`}
        >
          <StatusIcon className="w-4 h-4" />
          <span>{response ? 'Responded' : 'Pending'}</span>
        </span>
      </div>

      {poll.link_url && isHttpUrl(poll.link_url) && (
        <a
          href={poll.link_url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center space-x-2 text-blue-400 hover:text-blue-300 underline text-sm"
        >
          <ExternalLink className="w-4 h-4" />
          <span>
            {poll.poll_category === 'G-Form Poll' ? 'Open G-Form' : poll.poll_category === 'Hackathon' ? 'Open hackathon page' : 'Open link'}
          </span>
        </a>
      )}

      <div className="mt-4 pt-4 border-t border-slate-600">
        {response && !isEditing ? (
          <div className="flex flex-col sm:flex-row justify-between items-start gap-3">
            <div>
              <p className="text-slate-300 mb-1">
                <strong>Your Response:</strong> {response.response}
              </p>
              <p className="text-xs sm:text-sm text-slate-400">Responded at: {formatDateTime(response.responded_at)}</p>
            </div>
            <button onClick={() => setIsEditing(true)} className="btn-secondary flex items-center space-x-2">
              <Edit className="w-4 h-4" />
              <span>Edit Response</span>
            </button>
          </div>
        ) : (
          <ResponseForm
            poll={poll}
            existing={response}
            onSaved={async () => {
              await onSaved().finally(() => setIsEditing(false))
            }}
            onCancel={response && (() => setIsEditing(false))}
          />
        )}
      </div>
    </article>
  )
}
