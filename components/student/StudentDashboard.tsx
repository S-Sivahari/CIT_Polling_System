'use client'

import { useState } from 'react'
import { BarChart3, Building, Calendar, ExternalLink, GraduationCap, LogOut, Trophy, User, type LucideIcon } from 'lucide-react'
import { signOut } from 'next-auth/react'
import PollCard from './PollCard'
import { EmptyState, FadeIn, PageStatus, RefreshButton } from '@/components/ui'
import { LIVE_REFRESH_MS, useApi } from '@/lib/api'
import type { PollCategory, StudentOverview } from '@/types'

const TABS: { label: string; icon: LucideIcon; categories: PollCategory[] }[] = [
  { label: 'General Poll', icon: BarChart3, categories: ['General Poll', 'Attendance', 'Problems Solved'] },
  { label: 'Hackathon', icon: Trophy, categories: ['Hackathon'] },
  { label: 'G-Form Poll', icon: ExternalLink, categories: ['G-Form Poll'] },
]

export default function StudentDashboard() {
  const { data, error, refresh } = useApi<StudentOverview>('/api/student', LIVE_REFRESH_MS)
  const [activeTab, setActiveTab] = useState(TABS[0])

  if (!data) return <PageStatus error={error} onRetry={() => refresh().catch(() => {})} />

  const { student, polls, responses } = data
  const responseByPoll = new Map(responses.map((response) => [response.poll_id, response]))
  const pollsIn = (tab: (typeof TABS)[number]) => polls.filter((poll) => tab.categories.includes(poll.poll_category))
  const visiblePolls = pollsIn(activeTab)

  return (
    <div className="dashboard-bg">
      <header className="header">
        <div className="max-w-7xl mx-auto mobile-container flex justify-between items-center py-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-primary-500/20 rounded-full flex items-center justify-center border border-primary-500/30">
              <GraduationCap className="w-6 h-6 text-primary-400" />
            </div>
            <div>
              <h1 className="mobile-text-lg font-semibold text-white">Student Dashboard</h1>
              <p className="text-xs sm:text-sm text-slate-300">
                {student.name} • {student.department} {student.section}
              </p>
            </div>
          </div>
          <button
            onClick={() => signOut({ callbackUrl: '/login' })}
            className="flex items-center space-x-2 text-slate-300 hover:text-white transition-colors px-3 py-2 rounded-lg hover:bg-slate-700"
          >
            <LogOut className="w-5 h-5" />
            <span>Logout</span>
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto mobile-container mobile-p">
        {error && (
          <p role="alert" className="mb-4 p-3 rounded-lg bg-red-500/20 border border-red-500/30 text-red-200 text-sm">
            Could not refresh: {error}
          </p>
        )}

        <div className="card mobile-mb mobile-grid">
          {[
            { label: 'Name', value: student.name, icon: User },
            { label: 'Department', value: `${student.department} ${student.section}`, icon: Building },
            { label: 'Registration', value: student.reg_no, icon: Calendar },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-primary-500/20 rounded-full flex items-center justify-center border border-primary-500/30">
                <Icon className="w-5 h-5 text-primary-400" />
              </div>
              <div>
                <p className="text-xs sm:text-sm text-slate-400">{label}</p>
                <p className="mobile-text-sm text-white">{value}</p>
              </div>
            </div>
          ))}
        </div>

        <nav className="flex flex-col sm:flex-row gap-2 mobile-mb bg-slate-800 p-1 rounded-xl shadow-lg">
          {TABS.map((tab) => {
            const pending = pollsIn(tab).filter((poll) => !responseByPoll.has(poll.id)).length
            return (
              <button
                key={tab.label}
                onClick={() => setActiveTab(tab)}
                className={`relative flex-1 flex items-center justify-center space-x-2 py-3 px-4 rounded-lg font-medium border transition-all ${
                  activeTab === tab
                    ? 'bg-primary-500/20 text-primary-400 border-primary-500/30'
                    : 'text-slate-300 border-transparent hover:text-white hover:bg-slate-700/50'
                }`}
              >
                <tab.icon className="w-5 h-5" />
                <span>{tab.label}</span>
                {pending > 0 && (
                  <span
                    aria-label={`${pending} pending`}
                    className="absolute -top-1 -right-1 min-w-5 h-5 px-1 bg-orange-500 rounded-full flex items-center justify-center text-xs font-bold text-white"
                  >
                    {pending}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        <FadeIn key={activeTab.label} className="mobile-space-y">
          <div className="flex justify-between items-center">
            <h2 className="mobile-text-xl font-bold text-white">{activeTab.label}</h2>
            <RefreshButton onRefresh={refresh} />
          </div>
          {visiblePolls.length === 0 ? (
            <EmptyState icon={activeTab.icon} title="No polls available">
              Check back later for new polls from your faculty.
            </EmptyState>
          ) : (
            visiblePolls.map((poll) => (
              <PollCard key={poll.id} poll={poll} response={responseByPoll.get(poll.id)} onSaved={refresh} />
            ))
          )}
        </FadeIn>
      </main>
    </div>
  )
}
