'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { AlertCircle, RefreshCw, type LucideIcon } from 'lucide-react'
import { signOut } from 'next-auth/react'
import toast from 'react-hot-toast'
import { errorMessage } from '@/lib/api'

export function FadeIn({ children, className = 'space-y-4' }: { children: ReactNode; className?: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className={className}>
      {children}
    </motion.div>
  )
}

export function Spinner({ className = 'w-4 h-4' }: { className?: string }) {
  return <div className={`${className} border-2 border-white border-t-transparent rounded-full animate-spin`} />
}

/** Full-page state shown until the first load finishes or fails. */
export function PageStatus({ error, onRetry }: { error: string | null; onRetry: () => void }) {
  return (
    <div className="dashboard-bg flex items-center justify-center p-4">
      {error ? (
        <div className="card text-center max-w-md" role="alert">
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Could not load your dashboard</h2>
          <p className="text-slate-300 mb-6">{error}</p>
          <div className="flex justify-center space-x-3">
            <button onClick={onRetry} className="btn-primary">
              Try again
            </button>
            <button onClick={() => signOut({ callbackUrl: '/login' })} className="btn-secondary">
              Logout
            </button>
          </div>
        </div>
      ) : (
        <div className="text-center" role="status">
          <Spinner className="w-12 h-12 mx-auto mb-4" />
          <p className="text-slate-300">Loading your dashboard...</p>
        </div>
      )}
    </div>
  )
}

export function EmptyState({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: ReactNode }) {
  return (
    <div className="text-center py-12">
      <Icon className="w-16 h-16 text-slate-400 mx-auto mb-4" />
      <h3 className="text-lg font-medium text-white mb-2">{title}</h3>
      <p className="text-slate-300">{children}</p>
    </div>
  )
}

export function RefreshButton({ onRefresh, className = 'btn-accent' }: { onRefresh: () => Promise<unknown>; className?: string }) {
  const [busy, setBusy] = useState(false)
  const handleClick = async () => {
    setBusy(true)
    try {
      await onRefresh()
      toast.success('Data refreshed')
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }
  return (
    <button onClick={handleClick} disabled={busy} className={`${className} flex items-center justify-center space-x-2 disabled:opacity-50`}>
      <RefreshCw className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} />
      <span>{busy ? 'Refreshing...' : 'Refresh'}</span>
    </button>
  )
}

/** Dialog that closes on Escape and stops the page behind it from scrolling. */
export function Modal({
  title,
  onClose,
  locked = false,
  size = 'max-w-4xl',
  children,
}: {
  title: string
  onClose: () => void
  /** While true the dialog cannot be dismissed. */
  locked?: boolean
  size?: string
  children: ReactNode
}) {
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !locked) onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [locked, onClose])

  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [])

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className={`bg-gradient-to-br from-slate-800 to-slate-900 rounded-3xl shadow-2xl p-6 w-full ${size} max-h-[90vh] overflow-y-auto border border-slate-700/50`}
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-white">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            disabled={locked}
            aria-label="Close"
            className="w-9 h-9 text-slate-400 hover:text-white hover:bg-slate-700 rounded-full transition-colors disabled:opacity-50"
          >
            ✕
          </button>
        </div>
        {children}
      </motion.div>
    </div>
  )
}
