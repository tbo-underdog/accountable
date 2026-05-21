import { useEffect, useState } from "react"
import { getDashboard, type DashboardData } from "@/lib/commands"

export type { DashboardData }

export function useDashboard() {
  const [data,    setData]    = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState<string | null>(null)

  useEffect(() => {
    getDashboard()
      .then(setData)
      .catch(e => setError(typeof e === "string" ? e : "Failed to load dashboard"))
      .finally(() => setLoading(false))
  }, [])

  return { data, loading, error }
}
