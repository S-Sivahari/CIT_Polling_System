import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { Toaster } from 'react-hot-toast'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'PollFlow - College Poll Management System',
  description: 'Polls and attendance for college students and faculty',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} bg-slate-900 text-slate-100 antialiased`}>
        {children}
        <Toaster
          position="top-right"
          toastOptions={{ style: { background: '#1e293b', color: '#f1f5f9', border: '1px solid #475569' } }}
        />
      </body>
    </html>
  )
}
