import { Users } from 'lucide-react'
import GoogleSignInButton from '@/components/GoogleSignInButton'
import { redirectIfSignedIn } from '@/lib/server/session'

export default async function LoginPage() {
  await redirectIfSignedIn()
  return (
    <main className="dashboard-bg flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(14,165,233,0.1),transparent_50%)]" />
      <div className="card relative w-full max-w-lg text-center">
        <h1 className="text-3xl sm:text-4xl font-bold text-white mb-6">Chennai Institute of Technology</h1>
        <h2 className="text-2xl font-semibold text-accent-400 mb-6">Poll Management System</h2>
        <div className="w-20 h-20 bg-accent-500/20 rounded-full flex items-center justify-center mx-auto mb-6 border border-accent-500/30">
          <Users className="w-10 h-10 text-accent-400" />
        </div>
        <p className="text-lg text-slate-300 mb-10">Sign in with your college Google account</p>
        <GoogleSignInButton />
        <p className="mt-6 text-sm text-slate-400">Use your college email (@citchennai.net)</p>
      </div>
    </main>
  )
}
