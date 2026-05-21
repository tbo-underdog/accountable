import { AppNav } from "@/components/AppNav"

interface PageShellProps {
  children: React.ReactNode
  loading?: boolean
  error?: string | null
}

export function PageShell({ children, loading, error }: PageShellProps) {
  return (
    <div className="min-h-screen bg-slate-950">
      <AppNav />
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <p className="text-slate-400">Loading…</p>
        </div>
      ) : error ? (
        <div className="flex items-center justify-center h-64">
          <p className="text-red-400">{error}</p>
        </div>
      ) : (
        children
      )}
    </div>
  )
}
