'use client'

import { useState, type ReactNode } from 'react'
import toast from 'react-hot-toast'
import { Modal, Spinner } from '@/components/ui'
import { api, errorMessage } from '@/lib/api'
import { formatDateTime, fromDateAndTime, toDateAndTime, todayLabel } from '@/lib/format'
import {
  DEFAULT_ABSENT_PROMPT,
  MAX_AUTO_DELETE_DAYS,
  MAX_OPTIONS,
  MIN_OPTIONS,
  PERMANENT,
  autoDeleteAt,
  needsLink,
  sectionLabel,
  validatePoll,
  type PollFormErrors,
} from '@/lib/poll-rules'
import type { ClassRow, ContestType, PollCategory, PollInput, StaffPoll, TargetGender } from '@/types'

interface Template {
  name: string
  shortName: string
  category: PollCategory
  icon: string
  color: string
  description: string
  days: number
  options: string[]
  contestType: ContestType | null
  title: (contestType: ContestType | null) => string
}

const capitalise = (value: string) => value.charAt(0).toUpperCase() + value.slice(1)

const TEMPLATES: Template[] = [
  {
    name: 'LeetCode Attendance',
    shortName: 'LeetCode',
    category: 'Attendance',
    icon: '📊',
    color: 'from-amber-700 to-amber-800',
    description: 'Track LeetCode contest attendance',
    days: 1,
    options: ['Present', 'Absent'],
    contestType: 'weekly',
    title: (type) => `LeetCode Attendance ${capitalise(type ?? 'weekly')} ${todayLabel()}`,
  },
  {
    name: 'G-Form Poll',
    shortName: 'G-Form',
    category: 'G-Form Poll',
    icon: '📋',
    color: 'from-purple-600 to-purple-700',
    description: 'Link to Google Forms for surveys',
    days: 2,
    options: ['Submitted', 'Not Submitted'],
    contestType: null,
    title: () => '',
  },
  {
    name: 'CodeChef Attendance',
    shortName: 'CodeChef',
    category: 'Attendance',
    icon: '🍳',
    color: 'from-gray-500 to-gray-600',
    description: 'Track CodeChef contest attendance',
    days: 1,
    options: ['Present', 'Absent'],
    contestType: null,
    title: () => `CodeChef Attendance ${todayLabel()}`,
  },
  {
    name: 'General Poll',
    shortName: 'General',
    category: 'General Poll',
    icon: '📝',
    color: 'from-blue-500 to-blue-600',
    description: 'Create custom polls with questions',
    days: 2,
    options: ['Yes', 'No'],
    contestType: null,
    title: () => '',
  },
  {
    name: 'Hackathon',
    shortName: 'Hackathon',
    category: 'Hackathon',
    icon: '🏆',
    color: 'from-pink-500 to-pink-600',
    description: 'Track hackathon participation',
    days: 3,
    options: ['Participated', 'Not Participated'],
    contestType: null,
    title: () => '',
  },
  {
    name: 'Problems Solved',
    shortName: 'Problems',
    category: 'Problems Solved',
    icon: '🎯',
    color: 'from-green-500 to-green-600',
    description: 'Track problems solved by students',
    days: 1,
    options: ['0', '1', '2', '3', '4', 'Absent'],
    contestType: null,
    title: () => `Problems Solved ${todayLabel()}`,
  },
]

/** LeetCode and CodeChef attendance share a category; only LeetCode has a contest type. */
const templateOf = (poll: StaffPoll) =>
  TEMPLATES.find(
    (item) => item.category === poll.poll_category && (item.contestType !== null) === (poll.contest_type !== null)
  ) ?? TEMPLATES.find((item) => item.category === poll.poll_category)!

const FIELD =
  'w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 text-white placeholder-slate-400 [color-scheme:dark]'

function Field({ label, htmlFor, error, hint, children }: { label: string; htmlFor?: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="block text-sm font-medium text-white mb-2">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-400">
          {error}
        </p>
      )}
    </div>
  )
}

function Choices<T extends string>({ value, options, onChange }: { value: T | null; options: { value: T; label: string }[]; onChange: (value: T) => void }) {
  return (
    <div className="flex space-x-3">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            value === option.value ? 'bg-blue-500 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

type DateTime = { date: string; time: string }

function DateTimeInput({ id, value, defaultTime, onChange }: { id: string; value: DateTime; defaultTime: string; onChange: (value: DateTime) => void }) {
  return (
    <div className="flex space-x-2">
      <input
        id={id}
        type="date"
        value={value.date}
        onChange={(event) => onChange({ date: event.target.value, time: value.time || defaultTime })}
        className={FIELD}
      />
      <input
        type="time"
        aria-label="Time"
        value={value.time}
        onChange={(event) => onChange({ ...value, time: event.target.value })}
        className={`${FIELD} max-w-32`}
      />
      {value.date && (
        <button
          type="button"
          aria-label="Clear date"
          onClick={() => onChange({ date: '', time: '' })}
          className="px-2 text-red-400 hover:text-red-300"
        >
          ✕
        </button>
      )}
    </div>
  )
}

interface Props {
  /** The poll being edited, or nothing to create a new one. */
  poll?: StaffPoll
  classes: ClassRow[]
  onClose: () => void
  onSaved: () => void
}

export default function PollModal({ poll, classes, onClose, onSaved }: Props) {
  const [step, setStep] = useState<'template' | 'details' | 'review'>(poll ? 'details' : 'template')
  const [template, setTemplate] = useState<Template>(poll ? templateOf(poll) : TEMPLATES[0])
  const [title, setTitle] = useState(poll?.title ?? '')
  const [contestType, setContestType] = useState<ContestType | null>(poll?.contest_type ?? null)
  const [customQuestion, setCustomQuestion] = useState(poll?.custom_question ?? DEFAULT_ABSENT_PROMPT)
  const [options, setOptions] = useState<string[]>(poll?.options ?? [])
  const [linkUrl, setLinkUrl] = useState(poll?.link_url ?? '')
  const [targetGender, setTargetGender] = useState<TargetGender>(poll?.target_gender ?? 'all')
  const [classIds, setClassIds] = useState<number[]>(
    poll ? poll.classes.map((item) => item.id) : classes.length === 1 ? [classes[0].id] : []
  )
  const [deadline, setDeadline] = useState<DateTime>(() => toDateAndTime(poll?.deadline_at ?? null))
  const [scheduled, setScheduled] = useState<DateTime>(() => toDateAndTime(poll?.scheduled_at_time ?? null))
  const [autoDeleteDays, setAutoDeleteDays] = useState(poll?.auto_delete_days ?? 2)
  const [errors, setErrors] = useState<PollFormErrors>({})
  const [isSaving, setIsSaving] = useState(false)

  const isAttendance = template.category === 'Attendance'

  const chooseTemplate = (next: Template) => {
    setTemplate(next)
    setContestType(next.contestType)
    setTitle(next.title(next.contestType))
    setOptions(next.options)
    setAutoDeleteDays(next.days)
    setErrors({})
    setStep('details')
  }

  /** Keeps the stored seconds when a time was not touched, since the inputs only hold minutes. */
  const resolveTime = (value: DateTime, stored: string | null | undefined, defaultTime: string) => {
    const original = toDateAndTime(stored ?? null)
    const untouched = value.date === original.date && value.time === original.time
    return untouched ? stored ?? null : fromDateAndTime(value.date, value.time, defaultTime)
  }

  const buildInput = (): PollInput => ({
    classIds,
    title: title.trim(),
    category: template.category,
    contestType,
    customQuestion: isAttendance ? customQuestion.trim() || null : null,
    options: options.map((option) => option.trim()).filter(Boolean),
    linkUrl: linkUrl.trim() || null,
    targetGender,
    deadlineAt: resolveTime(deadline, poll?.deadline_at, '23:59'),
    scheduledAt: resolveTime(scheduled, poll?.scheduled_at_time, '00:00'),
    autoDeleteDays,
  })

  const validate = (input: PollInput) => {
    const keepClock =
      poll && input.autoDeleteDays === poll.auto_delete_days && input.scheduledAt === (poll.scheduled_at_time ?? null)
    const found = validatePoll(input, {
      previousDeadline: poll?.deadline_at,
      deleteAt: keepClock ? poll.auto_delete_at : autoDeleteAt(input.autoDeleteDays, input.scheduledAt),
    })
    setErrors(found)
    if (Object.keys(found).length === 0) return true
    setStep('details')
    toast.error('Please fix the errors before continuing')
    return false
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    const input = buildInput()
    if (!validate(input)) return
    if (!poll && step === 'details') {
      setStep('review')
      return
    }
    setIsSaving(true)
    try {
      await (poll ? api(`/api/polls/${poll.id}`, 'PATCH', input) : api('/api/polls', 'POST', input))
      toast.success(poll ? 'Poll updated' : input.scheduledAt && new Date(input.scheduledAt) > new Date() ? 'Poll scheduled' : 'Poll created')
      onSaved()
    } catch (error) {
      toast.error(errorMessage(error))
      setIsSaving(false)
    }
  }

  const chosenClasses = (poll?.classes ?? classes).filter((item) => classIds.includes(item.id))

  return (
    <Modal title={poll ? 'Edit Poll' : 'Create New Poll'} onClose={onClose} locked={isSaving}>
      {step === 'template' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {TEMPLATES.map((item) => (
            <button
              key={item.name}
              type="button"
              onClick={() => chooseTemplate(item)}
              className={`p-5 rounded-2xl bg-gradient-to-br ${item.color} text-white text-left transition-all hover:shadow-lg hover:scale-[1.02] flex items-start space-x-3`}
            >
              <span className="text-2xl">{item.icon}</span>
              <span>
                <span className="block font-semibold mb-1">{item.name}</span>
                <span className="block text-white/80 text-xs">{item.description}</span>
              </span>
            </button>
          ))}
        </div>
      )}

      {step === 'details' && (
        <form onSubmit={handleSubmit} noValidate>
          <fieldset disabled={isSaving} className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {TEMPLATES.map((item) => (
                <button
                  key={item.name}
                  type="button"
                  aria-pressed={template === item}
                  onClick={() => template !== item && chooseTemplate(item)}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                    template === item
                      ? `bg-gradient-to-br ${item.color} text-white shadow-lg`
                      : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
                  }`}
                >
                  {item.shortName}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-4">
                {template.contestType && (
                  <Field label="Contest Type">
                    <Choices
                      value={contestType}
                      options={[
                        { value: 'weekly', label: 'Weekly' },
                        { value: 'biweekly', label: 'Biweekly' },
                      ]}
                      onChange={(type) => {
                        // Follow the contest type only while the title is still the suggested one.
                        if (title === template.title(contestType)) setTitle(template.title(type))
                        setContestType(type)
                      }}
                    />
                  </Field>
                )}

                <Field label="Target Gender">
                  <Choices
                    value={targetGender}
                    options={[
                      { value: 'all', label: 'All' },
                      { value: 'boys', label: 'Boys' },
                      { value: 'girls', label: 'Girls' },
                    ]}
                    onChange={setTargetGender}
                  />
                </Field>

                <Field label="Poll Question" htmlFor="poll-title" error={errors.title}>
                  <input
                    id="poll-title"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    maxLength={255}
                    placeholder="Enter your poll question..."
                    className={FIELD}
                  />
                </Field>

                {needsLink(template.category) && (
                  <Field
                    label={template.category === 'Hackathon' ? 'Hackathon Link' : 'G-Form Link'}
                    htmlFor="poll-link"
                    error={errors.linkUrl}
                  >
                    <input
                      id="poll-link"
                      type="url"
                      value={linkUrl}
                      onChange={(event) => setLinkUrl(event.target.value)}
                      placeholder={template.category === 'Hackathon' ? 'https://hackathon-event.com' : 'https://forms.google.com/...'}
                      className={FIELD}
                    />
                  </Field>
                )}

                <Field label="Poll Options" error={errors.options}>
                  <div className="space-y-2">
                    {options.map((option, index) => (
                      <div key={index} className="flex items-center space-x-3">
                        <span className="w-8 h-8 flex-shrink-0 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-sm font-bold text-white">
                          {index + 1}
                        </span>
                        <input
                          aria-label={`Option ${index + 1}`}
                          value={option}
                          onChange={(event) =>
                            setOptions(options.map((item, i) => (i === index ? event.target.value : item)))
                          }
                          placeholder={`Option ${index + 1}`}
                          className={FIELD}
                        />
                        {options.length > MIN_OPTIONS && (
                          <button
                            type="button"
                            aria-label={`Remove option ${index + 1}`}
                            onClick={() => setOptions(options.filter((_, i) => i !== index))}
                            className="p-2 text-red-400 hover:text-white hover:bg-red-500/20 rounded-lg"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  {options.length < MAX_OPTIONS && (
                    <button
                      type="button"
                      onClick={() => setOptions([...options, ''])}
                      className="mt-3 w-full py-2 px-3 border-2 border-dashed border-blue-400 text-blue-300 hover:text-white hover:bg-blue-500/10 rounded-lg font-medium text-sm"
                    >
                      + Add Option
                    </button>
                  )}
                </Field>
              </div>

              <div className="space-y-4">
                {poll ? (
                  <Field label="Sections" hint="Sections cannot be changed after a poll is created.">
                    <p className="text-slate-200">{poll.classes.map((item) => sectionLabel(item, poll.classes)).join(', ')}</p>
                  </Field>
                ) : (
                  <Field label="Sections" error={errors.classIds}>
                    {classes.length > 1 && (
                      <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
                        <span>Selected: {classIds.length}</span>
                        <button
                          type="button"
                          onClick={() => setClassIds(classIds.length === classes.length ? [] : classes.map((item) => item.id))}
                          className="px-3 py-1 rounded-md font-medium bg-slate-700 text-slate-200 hover:bg-slate-600 border border-slate-600"
                        >
                          {classIds.length === classes.length ? 'Clear All' : 'Select All'}
                        </button>
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2">
                      {classes.map((item) => {
                        const isSelected = classIds.includes(item.id)
                        return (
                          <button
                            key={item.id}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() =>
                              setClassIds(isSelected ? classIds.filter((id) => id !== item.id) : [...classIds, item.id])
                            }
                            className={`min-w-12 px-3 py-2 rounded-lg text-sm font-semibold border transition-colors ${
                              isSelected
                                ? 'bg-blue-600 text-white border-blue-500'
                                : 'bg-slate-800 text-slate-200 border-slate-600 hover:bg-slate-700'
                            }`}
                          >
                            {sectionLabel(item, classes)}
                          </button>
                        )
                      })}
                    </div>
                  </Field>
                )}

                <Field
                  label="Deadline (Optional)"
                  htmlFor="poll-deadline"
                  error={errors.deadlineAt}
                  hint="Students cannot see or answer the poll after this."
                >
                  <DateTimeInput id="poll-deadline" value={deadline} defaultTime="23:59" onChange={setDeadline} />
                </Field>

                <Field
                  label="Publish Later (Optional)"
                  htmlFor="poll-schedule"
                  error={errors.scheduledAt}
                  hint="Students see the poll from this date and time."
                >
                  <DateTimeInput id="poll-schedule" value={scheduled} defaultTime="00:00" onChange={setScheduled} />
                </Field>

                <Field
                  label="Auto-Delete After"
                  htmlFor="poll-auto-delete"
                  hint={
                    poll
                      ? `Currently ${poll.auto_delete_at ? formatDateTime(poll.auto_delete_at) : 'never'}. Changing this restarts the countdown from now.`
                      : 'The poll and its responses are deleted this long after students can first see it.'
                  }
                >
                  <select
                    id="poll-auto-delete"
                    value={autoDeleteDays}
                    onChange={(event) => setAutoDeleteDays(Number(event.target.value))}
                    className={FIELD}
                  >
                    {Array.from({ length: MAX_AUTO_DELETE_DAYS }, (_, index) => index + 1).map((day) => (
                      <option key={day} value={day}>
                        {day} {day === 1 ? 'day' : 'days'}
                      </option>
                    ))}
                    <option value={PERMANENT}>Permanent</option>
                  </select>
                </Field>

                {isAttendance && (
                  <Field
                    label="Question for Absent Students"
                    htmlFor="poll-reason"
                    hint='Students who choose "Absent" must answer this.'
                  >
                    <input
                      id="poll-reason"
                      value={customQuestion}
                      onChange={(event) => setCustomQuestion(event.target.value)}
                      maxLength={255}
                      placeholder={DEFAULT_ABSENT_PROMPT}
                      className={FIELD}
                    />
                  </Field>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-4 pt-4 border-t border-slate-700">
              <button type="button" onClick={onClose} className="px-6 py-3 bg-slate-700 text-slate-300 rounded-lg hover:bg-slate-600 font-medium">
                Cancel
              </button>
              <button type="submit" className="px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 font-medium flex items-center gap-2 disabled:opacity-50">
                {isSaving && <Spinner />}
                {poll ? (isSaving ? 'Updating...' : 'Update Poll') : 'Review & Create →'}
              </button>
            </div>
          </fieldset>
        </form>
      )}

      {step === 'review' && (
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="bg-slate-800 rounded-2xl p-6 border-2 border-slate-600">
            <div className="flex items-start justify-between gap-4 mb-6">
              <p className="text-xl font-bold text-white break-words min-w-0">{title}</p>
              <span className={`px-4 py-2 rounded-lg font-bold text-white bg-gradient-to-br ${template.color}`}>{template.name}</span>
            </div>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              {[
                ['Options', options.filter((option) => option.trim()).join(', ')],
                ['Sections', chosenClasses.map((item) => sectionLabel(item, classes)).join(', ')],
                ['For', { all: 'All students', boys: 'Boys only', girls: 'Girls only' }[targetGender]],
                ['Publishes', scheduled.date ? formatDateTime(fromDateAndTime(scheduled.date, scheduled.time, '00:00')) : 'Immediately'],
                ['Deadline', deadline.date ? formatDateTime(fromDateAndTime(deadline.date, deadline.time, '23:59')) : 'None'],
                ['Auto-delete', autoDeleteDays === PERMANENT ? 'Never' : `After ${autoDeleteDays} ${autoDeleteDays === 1 ? 'day' : 'days'}`],
                ...(needsLink(template.category) ? [['Link', linkUrl]] : []),
              ].map(([label, value]) => (
                <div key={label} className="bg-slate-700/60 rounded-lg p-4 min-w-0">
                  <dt className="text-slate-400 mb-1">{label}</dt>
                  <dd className="text-white font-medium break-words">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => setStep('details')}
              disabled={isSaving}
              className="flex-1 py-4 px-6 bg-slate-600 text-white rounded-xl hover:bg-slate-500 font-bold text-lg disabled:opacity-50"
            >
              ← Edit
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 py-4 px-6 bg-green-500 text-white rounded-xl hover:bg-green-600 font-bold text-lg disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isSaving && <Spinner />}
              {isSaving ? 'Creating...' : 'Create Poll ✓'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  )
}
