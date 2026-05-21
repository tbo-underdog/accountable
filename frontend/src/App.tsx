import { useState, useEffect } from "react"
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import { getSettings } from "@/lib/commands"
import { DashboardPage } from "@/pages/DashboardPage"
import { DebtsPage } from "@/pages/DebtsPage"
import { BudgetPage } from "@/pages/BudgetPage"
import { BudgetCategoryPage } from "@/pages/BudgetCategoryPage"
import { SettingsPage } from "@/pages/SettingsPage"
import { OnboardingPage } from "@/pages/OnboardingPage"
import { InvestmentsPage } from "@/pages/InvestmentsPage"

export default function App() {
  const [onboarded, setOnboarded] = useState<boolean | null>(null)

  useEffect(() => {
    getSettings().then(s => setOnboarded(s.onboarded)).catch(() => setOnboarded(false))
  }, [])

  if (onboarded === null) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-red-600 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!onboarded) {
    return <OnboardingPage onComplete={() => setOnboarded(true)} />
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/"                   element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard"          element={<DashboardPage />} />
        <Route path="/debts"              element={<DebtsPage />} />
        <Route path="/budget"             element={<BudgetPage />} />
        <Route path="/budget/:categoryId" element={<BudgetCategoryPage />} />
        <Route path="/investments"        element={<InvestmentsPage />} />
        <Route path="/settings"           element={<SettingsPage />} />
        <Route path="*"                   element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
