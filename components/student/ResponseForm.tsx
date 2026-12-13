'use client'

import { useState } from 'react'
import toast from 'react-hot-toast'
import { Spinner } from '@/components/ui'
import { api, errorMessage } from '@/lib/api'
import { DEFAULT_ABSENT_PROMPT, MAX_COMMENT_LENGTH, acceptsComment, needsReason } from '@/lib/poll-rules'
import type { PollResponse, StudentPoll } from '@/types'

interface Props {
  poll: StudentPoll
  /** The student's earlier answer, when they are changing it. */
  existing?: PollResponse
  onSaved: () => Promise<void>
  onCancel?: () => void
}

/** The comment is stored after the option, as "Absent - had fever". */
function existingComment(poll: StudentPoll, existing?: PollResponse) {
  const prefix = `${poll.options[existing?.option_index ?? -1]} - `
  return existing?.response?.startsWith(prefix) ? existing.response.slice(prefix.length) : ''
}

export default function ResponseForm({ poll, existing, onSaved, onCancel }: Props) {
  const [optionIndex, setOptionIndex] = useState<number | null>(existing?.option_index ?? null)
  const [comment, setComment] = useState(() => existingComment(poll, existing))
  const [isSaving, setIsSaving] = useState(false)

  const option = optionIndex === null ? undefined : poll.options[optionIndex]
  const reasonRequired = needsReason(poll.poll_category, option)
  const commentId = `comment-${poll.id}`

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (optionIndex === null) {
      toast.error('Please select an option')
      return
    }
    setIsSaving(true)
    try {
      await api(`/api/polls/${poll.id}/response`, 'PUT', { optionIndex, comment })
      toast.success(existing ? 'Response updated' : 'Response submitted')
      await onSaved().catch(() => {}) // Saved; the dashboard shows any refresh error.
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mobile-space-y">
      <fieldset disabled={isSaving}>
        <legend className="text-sm font-medium text-slate-200 mb-3">Select an option:</legend>
        <div className="space-y-2">
          {poll.options.map((item, index) => (
            <label key={index} className="flex items-center space-x-3 cursor-pointer">
              <input
                type="radio"
                name={`poll-${poll.id}`}
                checked={optionIndex === index}
                onChange={() => setOptionIndex(index)}
                className="w-4 h-4"
              />
              <span className="text-slate-200">{item}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {acceptsComment(poll.poll_category, option) && (
        <div>
          <label htmlFor={commentId} className="block text-sm font-medium text-slate-200 mb-2">
            {reasonRequired
              ? `${poll.custom_question || DEFAULT_ABSENT_PROMPT} (Required)`
              : 'Additional Text Response (Optional)'}
          </label>
          <textarea
            id={commentId}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            maxLength={MAX_COMMENT_LENGTH}
            required={reasonRequired}
            disabled={isSaving}
            rows={3}
            className="input-field resize-none"
          />
        </div>
      )}

      <div className="flex space-x-3">
        <button type="submit" disabled={isSaving} className="btn-primary disabled:opacity-50 flex items-center space-x-2">
          {isSaving && <Spinner />}
          <span>{isSaving ? 'Saving...' : existing ? 'Update Response' : 'Submit Response'}</span>
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} disabled={isSaving} className="btn-secondary">
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}
