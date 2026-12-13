'use client'

import { useCallback, useState } from 'react'
import { BarChart3, Building, Download, Eye, LogOut, Plus, UserCheck, Users } from 'lucide-react'
import { signOut } from 'next-auth/react'
import toast from 'react-hot-toast'
import PollCard from './PollCard'
import PollModal from './PollModal'
import ResponsesTab from './ResponsesTab'
import StudentsTab from './StudentsTab'
import { EmptyState, FadeIn, PageStatus, RefreshButton } from '@/components/ui'
import { LIVE_REFRESH_MS, api, errorMessage, useApi } from '@/lib/api'
import { exportPollResults, exportStudents } from '@/lib/export'
import { classLabel } from '@/lib/poll-rules'
import type { ClassStudent, PollResults, StaffOverview, StaffPoll } from '@/types'

const TABS = [
  { id: 'overview', label: 'Overview', icon: BarChart3, color: 'from-blue-500 to-cyan-500' },
  { id: 'students', label: 'Students', icon: Users, color: 'from-emerald-500 to-teal-500' },
  { id: 'polls', label: 'Polls', icon: BarChart3, color: 'from-purple-500 to-pink-500' },
  { id: 'responses', label: 'Responses', icon: Eye, color: 'from-orange-500 to-red-500' },
] as const

const ACTION = 'w-full flex items-center justify-center space-x-2 py-3 px-4 bg-gradient-to-r text-white font-medium rounded-lg transition-all shadow-md'

/** Dashboard for faculty (their own class) and HODs (every class in the department). */
export default function StaffDashboard() {
  const overview = useApi<StaffOverview>('/api/staff')
  const polls = useApi<StaffPoll[]>('/api/polls', LIVE_REFRESH_MS)
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]['id']>('overview')
  const [selectedPollId, setSelectedPollId] = useState<number | null>(null)
  const [form, setForm] = useState<{ poll?: StaffPoll } | null>(null)
  const [busyPollId, setBusyPollId] = useState<number | null>(null)

  const refreshOverview = overview.refresh
  const refreshPolls = polls.refresh
  const refreshAll = useCallback(() => Promise.all([refreshOverview(), refreshPolls()]), [refreshOverview, refreshPolls])
  const closeForm = useCallback(() => setForm(null), [])

  if (!overview.data || !polls.data) {
    return <PageStatus error={overview.error ?? polls.error} onRetry={() => refreshAll().catch(() => {})} />
  }

  const { staff, classes, students } = overview.data
  const isHod = staff.role === 'hod'
  const refreshError = overview.error ?? polls.error

  const openResponses = (poll: StaffPoll) => {
    setSelectedPollId(poll.id)
    setActiveTab('responses')
  }

  const saveStudents = async (title: string, rows: ClassStudent[]) => {
    try {
      await exportStudents(title, rows)
    } catch {
      toast.error('Could not create the Excel file')
    }
  }

  const saveResults = async (poll: StaffPoll, results: PollResults) => {
    try {
      await exportPollResults(poll, results)
    } catch {
      toast.error('Could not create the Excel file')
    }
  }

  const withBusyPoll = async (poll: StaffPoll, action: () => Promise<void>) => {
    setBusyPollId(poll.id)
    try {
      await action()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setBusyPollId(null)
    }
  }

  const exportFromCard = (poll: StaffPoll) =>
    withBusyPoll(poll, async () => saveResults(poll, await api<PollResults>(`/api/polls/${poll.id}/results`)))

  const deletePoll = (poll: StaffPoll) => {
    const scope = poll.classes.length > 1 ? ` from all ${poll.classes.length} sections` : ''
    if (!window.confirm(`Delete "${poll.title}" and its responses${scope}? This cannot be undone.`)) return
    return withBusyPoll(poll, async () => {
      await api(`/api/polls/${poll.id}`, 'DELETE')
      toast.success('Poll deleted')
      await refreshPolls()
    })
  }

  return (
    <div className="dashboard-bg">
      <header className="bg-gradient-to-r from-slate-800/95 via-slate-700/95 to-slate-800/95 border-b border-slate-600/50 shadow-2xl">
        <div className="max-w-7xl mx-auto mobile-container flex justify-between items-center gap-4 py-6">
          <div className="flex items-center space-x-4 min-w-0">
            <div
              className={`w-14 h-14 flex-shrink-0 bg-gradient-to-br rounded-2xl flex items-center justify-center shadow-lg ${
                isHod ? 'from-purple-500 to-pink-600' : 'from-blue-500 to-purple-600'
              }`}
            >
              <UserCheck className="w-7 h-7 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl sm:text-3xl font-bold text-white">{isHod ? 'HOD Dashboard' : 'Faculty Dashboard'}</h1>
              <p className="text-slate-300 mt-1">
                Welcome back, <span className="font-semibold text-blue-300">{staff.name}</span>
                <span className="text-slate-500"> • </span>
                {isHod ? `${staff.department} Department` : classes.map(classLabel).join(', ') || 'No class assigned'}
              </p>
            </div>
          </div>
          <button
            onClick={() => signOut({ callbackUrl: '/login' })}
            className="flex items-center space-x-2 px-4 sm:px-6 py-3 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-medium rounded-xl shadow-lg"
          >
            <LogOut className="w-5 h-5" />
            <span>Logout</span>
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto mobile-container py-4 sm:py-8">
        <nav className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4 sm:mb-8 bg-gradient-to-r from-slate-800/80 to-slate-700/80 p-2 rounded-2xl shadow-2xl border border-slate-600/30">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center justify-center space-x-2 py-3 px-4 rounded-xl font-semibold transition-all ${
                activeTab === tab.id
                  ? `bg-gradient-to-r ${tab.color} text-white shadow-lg`
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <tab.icon className="w-5 h-5" />
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>

        {refreshError && (
          <p role="alert" className="mb-4 p-3 rounded-lg bg-red-500/20 border border-red-500/30 text-red-200 text-sm">
            Could not refresh: {refreshError}
          </p>
        )}
        {classes.length === 0 && (
          <p role="alert" className="mb-4 p-3 rounded-lg bg-amber-500/20 border border-amber-500/30 text-amber-200 text-sm">
            Your account is not linked to a class, so there are no students or polls to show. Ask an administrator to check
            your department and section.
          </p>
        )}

        {activeTab === 'overview' && (
          <FadeIn className="space-y-6">
            <div className={`grid grid-cols-1 gap-6 ${isHod ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
              {[
                { label: 'Total Students', value: students.length, icon: Users, color: 'from-blue-500 to-cyan-500' },
                ...(isHod ? [{ label: 'Total Sections', value: classes.length, icon: Building, color: 'from-emerald-500 to-teal-500' }] : []),
                { label: 'Active Polls', value: polls.data.length, icon: BarChart3, color: 'from-purple-500 to-pink-500' },
              ].map(({ label, value, icon: Icon, color }) => (
                <div key={label} className="card text-center">
                  <div className={`w-16 h-16 bg-gradient-to-br ${color} rounded-xl flex items-center justify-center mx-auto mb-4 shadow-lg`}>
                    <Icon className="w-7 h-7 text-white" />
                  </div>
                  <p className="text-4xl font-bold text-white mb-2">{value}</p>
                  <p className="text-slate-300 text-lg font-medium">{label}</p>
                </div>
              ))}
            </div>
            <div className="card">
              <h2 className="text-lg font-bold text-white text-center mb-6">Quick Actions</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button onClick={() => setForm({})} disabled={classes.length === 0} className={`${ACTION} from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 disabled:opacity-50`}>
                  <Plus className="w-4 h-4" />
                  <span>Create New Poll</span>
                </button>
                <RefreshButton onRefresh={refreshAll} className={`${ACTION} from-blue-500 to-cyan-600 hover:from-blue-600 hover:to-cyan-700`} />
                <button
                  onClick={() => saveStudents(`Students ${isHod ? staff.department : classes.map(classLabel).join(' ')}`, students)}
                  disabled={students.length === 0}
                  className={`${ACTION} from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 disabled:opacity-50`}
                >
                  <Download className="w-4 h-4" />
                  <span>Export Student List</span>
                </button>
              </div>
            </div>
          </FadeIn>
        )}

        {activeTab === 'students' && <StudentsTab overview={overview.data} onRefresh={refreshOverview} onExport={saveStudents} />}

        {activeTab === 'polls' && (
          <FadeIn>
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold text-white">Polls</h2>
              <div className="flex items-center space-x-3">
                <RefreshButton onRefresh={refreshPolls} />
                <button onClick={() => setForm({})} disabled={classes.length === 0} className="flex items-center space-x-2 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg px-4 py-2 disabled:opacity-50">
                  <Plus className="w-5 h-5" />
                  <span>Create Poll</span>
                </button>
              </div>
            </div>
            {polls.data.length === 0 ? (
              <EmptyState icon={BarChart3} title="No polls created yet">
                Create your first poll to get started.
              </EmptyState>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {polls.data.map((poll) => (
                  <PollCard
                    key={poll.id}
                    poll={poll}
                    busy={busyPollId === poll.id}
                    onView={() => openResponses(poll)}
                    onEdit={() => setForm({ poll })}
                    onExport={() => exportFromCard(poll)}
                    onDelete={() => deletePoll(poll)}
                  />
                ))}
              </div>
            )}
          </FadeIn>
        )}

        {activeTab === 'responses' && (
          <ResponsesTab polls={polls.data} pollId={selectedPollId} onSelect={setSelectedPollId} onExport={saveResults} />
        )}
      </main>

      {form && (
        <PollModal
          poll={form.poll}
          classes={classes}
          onClose={closeForm}
          onSaved={() => {
            closeForm()
            refreshPolls().catch((error) => toast.error(errorMessage(error)))
          }}
        />
      )}
    </div>
  )
}
