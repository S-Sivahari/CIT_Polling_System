import { AlertCircle, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

const MESSAGES: Record<string, { title: string; text: string }> = {
  not_found: {
    title: 'Email Not Found',
    text: 'Your email is not in our records. Sign in with your college email (@citchennai.net), or ask your class advisor or administrator to add you.',
  },
  database_error: {
    title: 'System Error',
    text: 'We could not check your account because the database is not responding. Please try again later.',
  },
}

const DEFAULT = {
  title: 'Authentication Error',
  text: 'There was a problem with your login attempt. Please try again.',
}

export default function AuthErrorPage({ searchParams }: { searchParams: { type?: string | string[] } }) {
  const { title, text } = MESSAGES[String(searchParams.type)] ?? DEFAULT
  return (
    <main className="dashboard-bg flex items-center justify-center p-4">
      <div className="card w-full max-w-lg text-center">
        <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-6 border border-red-500/30">
          <AlertCircle className="w-10 h-10 text-red-400" />
        </div>
        <h1 className="text-2xl font-bold text-white mb-4">{title}</h1>
        <p className="text-lg text-slate-300 mb-8">{text}</p>
        <Link
          href="/login"
          className="flex items-center justify-center space-x-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 px-8 rounded-xl transition-colors shadow-lg"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Return to Login</span>
        </Link>
      </div>
    </main>
  )
}
