import { NavLink } from "react-router-dom"
import { LayoutDashboard, TrendingDown, Wallet, TrendingUp, Settings } from "lucide-react"

const NAV_ITEMS = [
  { to: "/dashboard",   label: "Dashboard",   icon: LayoutDashboard },
  { to: "/debts",       label: "Debts",       icon: TrendingDown },
  { to: "/budget",      label: "Budget",      icon: Wallet },
  { to: "/investments", label: "Investments", icon: TrendingUp },
  { to: "/settings",    label: "Settings",    icon: Settings },
]

export function AppNav() {
  return (
    <>
      {/* Desktop top nav */}
      <nav className="hidden sm:flex bg-slate-900 border-b border-slate-800 px-6 py-0 items-center">
        <span className="text-white font-bold text-lg tracking-tight py-4 mr-8">Accountable</span>
        <div className="flex items-center gap-1">
          {NAV_ITEMS.map(({ to, label }) => (
            <NavLink key={to} to={to}
              className={({ isActive }) =>
                `px-3 py-4 text-sm font-medium border-b-2 transition-colors ${
                  isActive
                    ? "border-red-500 text-white"
                    : "border-transparent text-slate-400 hover:text-white hover:border-slate-600"
                }`
              }>
              {label}
            </NavLink>
          ))}
        </div>
      </nav>

      {/* Mobile top bar */}
      <nav className="sm:hidden bg-slate-900 border-b border-slate-800 px-4 py-3 flex items-center">
        <span className="text-white font-bold tracking-tight">Accountable</span>
      </nav>

      {/* Mobile bottom tab bar */}
      <div className="sm:hidden fixed bottom-0 left-0 right-0 bg-slate-900 border-t border-slate-800 flex z-50">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to}
            className={({ isActive }) =>
              `flex-1 flex flex-col items-center gap-0.5 py-2.5 text-xs font-medium transition-colors ${
                isActive ? "text-red-400" : "text-slate-500 hover:text-slate-300"
              }`
            }>
            <Icon size={20} />
            {label}
          </NavLink>
        ))}
      </div>
    </>
  )
}
