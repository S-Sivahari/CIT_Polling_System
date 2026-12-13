'use client'

import { useState } from 'react'
import { Code, Download } from 'lucide-react'
import LeetCodeDialog from './LeetCodeDialog'
import SectionPicker from './SectionPicker'
import Table from './Table'
import { FadeIn, RefreshButton } from '@/components/ui'
import { classLabel } from '@/lib/poll-rules'
import type { ClassStudent, StaffOverview } from '@/types'

interface Props {
  overview: StaffOverview
  onRefresh: () => Promise<unknown>
  onExport: (title: string, students: ClassStudent[]) => void
}

export default function StudentsTab({ overview, onRefresh, onExport }: Props) {
  const { classes, students } = overview
  const [classId, setClassId] = useState<number | null>(null)
  const [showLeetCode, setShowLeetCode] = useState(false)

  const selected = classes.find((item) => item.id === classId)
  const visible = selected ? students.filter((student) => student.class_id === selected.id) : students
  const name = selected ? classLabel(selected) : classes.length === 1 ? classLabel(classes[0]) : overview.staff.department

  return (
    <FadeIn>
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white">Students</h2>
          <p className="text-slate-400">
            {visible.length} students in {name}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <RefreshButton onRefresh={onRefresh} />
          <button onClick={() => onExport(`Students ${name}`, visible)} className="btn-secondary flex items-center space-x-2">
            <Download className="w-4 h-4" />
            <span>Export</span>
          </button>
          <button
            onClick={() => setShowLeetCode(true)}
            className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 text-white font-medium rounded-lg"
          >
            <Code className="w-4 h-4" />
            <span>Fetch LeetCode Data</span>
          </button>
        </div>
      </div>

      {classes.length > 1 && (
        <SectionPicker
          classes={classes}
          value={classId}
          onChange={setClassId}
          count={(id) => students.filter((student) => id === null || student.class_id === id).length}
        />
      )}

      <Table
        rows={visible}
        rowKey={(student) => student.reg_no}
        headerStyle="from-violet-600/90 via-purple-600/90 to-fuchsia-600/90"
        empty="No students found"
        columns={[
          { header: 'Registration No', cell: (student) => student.reg_no, className: 'font-mono text-violet-300' },
          { header: 'Name', cell: (student) => student.name, className: 'text-white font-semibold' },
          { header: 'Email', cell: (student) => student.email },
          { header: 'Class', cell: (student) => `${student.department} ${student.section}`, className: 'text-emerald-300' },
          { header: 'LeetCode ID', cell: (student) => student.leetcode_contest_id || 'N/A', className: 'font-mono text-cyan-300' },
        ]}
      />

      {showLeetCode && <LeetCodeDialog title={name} students={visible} onClose={() => setShowLeetCode(false)} />}
    </FadeIn>
  )
}
