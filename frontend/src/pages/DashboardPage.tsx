import { useState, useEffect } from "react"
import { Link } from "react-router-dom"
import { TrendingDown, AlertTriangle, Plus } from "lucide-react"
import { PageShell } from "@/components/PageShell"
import { useDashboard } from "@/hooks/useDashboard"
import { DebtPayoffSlider } from "@/components/DebtPayoffSlider"
import { fmt, fmtExact } from "@/lib/format"
import { listAccounts } from "@/lib/commands"
import { INVESTMENT_ACCOUNT_TYPE_VALUES } from "@/lib/constants"

function StatCard({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent?: string }) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
      <p className="text-slate-400 text-sm mb-1">{label}</p>
      <p className={`text-2xl font-bold ${accent ?? "text-white"}`}>{value}</p>
      {sub && <p className="text-slate-500 text-xs mt-1">{sub}</p>}
    </div>
  )
}

export function DashboardPage() {
  const { data, loading, error } = useDashboard()
  const [portfolioTotal, setPortfolioTotal] = useState<number | null>(null)

  useEffect(() => {
    listAccounts()
      .then(all => {
        const inv = all.filter(a => (INVESTMENT_ACCOUNT_TYPE_VALUES as readonly string[]).includes(a.account_type))
        setPortfolioTotal(inv.reduce((s, a) => s + a.balance, 0))
      })
      .catch(() => setPortfolioTotal(null))
  }, [])

  if (loading || error || !data) {
    return <PageShell loading={loading} error={error ?? (!data ? "Something went wrong" : null)} />
  }

  const { net_worth, debts, debts_list, discretionary, budget, recent_transactions } = data
  const netWorthColor = net_worth.total >= 0 ? "text-emerald-400" : "text-red-400"
  const netWorthPrefix = net_worth.total >= 0 ? "" : "-"

  return (
    <PageShell>
      <main className="max-w-5xl mx-auto px-4 py-8 pb-24 sm:pb-8 space-y-6">

        {/* Stat row */}
        <div className={`grid grid-cols-1 gap-4 ${
          [debts.mortgage_count > 0, portfolioTotal !== null && portfolioTotal > 0].filter(Boolean).length === 2
            ? "sm:grid-cols-5"
            : [debts.mortgage_count > 0, portfolioTotal !== null && portfolioTotal > 0].some(Boolean)
              ? "sm:grid-cols-4"
              : "sm:grid-cols-3"
        }`}>
          <StatCard
            label="Net Worth"
            value={`${netWorthPrefix}${fmt(Math.abs(net_worth.total))}`}
            sub={`Assets ${fmt(net_worth.assets)} · Debts ${fmt(net_worth.debts)}`}
            accent={netWorthColor}
          />
          <StatCard
            label="Consumer Debt"
            value={fmt(debts.total_balance)}
            sub={`${debts.active_count} active · ${fmt(debts.monthly_minimum)}/mo minimum`}
            accent="text-red-400"
          />
          {debts.mortgage_count > 0 && (
            <StatCard
              label="Mortgage"
              value={fmt(debts.mortgage_balance)}
              sub={`${debts.mortgage_count} loan${debts.mortgage_count > 1 ? "s" : ""} · good debt`}
              accent="text-amber-400"
            />
          )}
          {portfolioTotal !== null && portfolioTotal > 0 && (
            <Link to="/investments" className="block">
              <StatCard
                label="Portfolio"
                value={fmt(portfolioTotal)}
                sub="investment accounts · view calculator"
                accent="text-emerald-400"
              />
            </Link>
          )}
          <StatCard
            label="Debt-Free Date"
            value={debts.debt_free_date
              ? new Date(debts.debt_free_date + "T00:00:00").toLocaleDateString("en-US", { month: "short", year: "numeric" })
              : "—"}
            sub={debts.debt_free_date ? "consumer debt, at minimums" : "No consumer debt"}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Debt attack plan */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-white font-semibold flex items-center gap-2">
                <TrendingDown size={18} className="text-red-400" />
                Debt Attack Plan
              </h2>
              <Link to="/debts" className="text-red-400 hover:text-red-300 text-sm flex items-center gap-1">
                <Plus size={14} /> Add debt
              </Link>
            </div>

            {debts.active_count === 0 ? (
              <div className="text-center py-8">
                <p className="text-slate-400 text-sm mb-3">No debts tracked yet</p>
                <Link to="/debts" className="text-red-400 hover:text-red-300 text-sm font-medium">
                  Add your first debt →
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                <DebtPayoffSlider
                  debts={debts_list.map(d => ({ ...d, id: String(d.id) }))}
                  maxExtra={discretionary}
                />
                <Link to="/debts" className="block text-slate-400 hover:text-white text-xs text-center pt-1 transition-colors">
                  Manage all {debts.active_count} debts →
                </Link>
              </div>
            )}
          </div>

          {/* Budget */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-white font-semibold flex items-center gap-2">
                <AlertTriangle size={18} className="text-amber-400" />
                Budget · {budget.period}
              </h2>
              <Link to="/budget" className="text-slate-400 hover:text-white text-sm">
                Manage →
              </Link>
            </div>

            {budget.categories.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-slate-400 text-sm mb-3">No budget limits set</p>
                <Link to="/budget" className="text-amber-400 hover:text-amber-300 text-sm font-medium">
                  Set up budgets →
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {budget.categories.slice(0, 5).map(cat => {
                  const pct = cat.limit > 0 ? Math.min((cat.spent / cat.limit) * 100, 100) : 0
                  return (
                    <div key={cat.category_id}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className={cat.over_budget ? "text-red-400" : "text-slate-300"}>{cat.name}</span>
                        <span className="text-slate-400">{fmtExact(cat.spent)} / {fmt(cat.limit)}</span>
                      </div>
                      <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${cat.over_budget ? "bg-red-500" : "bg-emerald-500"}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Next-action CTA */}
        {debts.active_count > 0 && discretionary > 0 && (
          <div className="bg-emerald-950/40 border border-emerald-800/40 rounded-xl px-5 py-4 flex items-start justify-between gap-4">
            <div>
              <p className="text-emerald-300 font-semibold text-sm">Your fastest win this month</p>
              <p className="text-emerald-400/80 text-xs mt-1">
                You have <span className="font-semibold text-emerald-300">{fmt(discretionary)}</span> left after bills and minimums.
                Put any extra toward your {debts.active_count === 1 ? "debt" : "smallest debt"} to pay it off faster.
              </p>
            </div>
            <Link to="/debts"
              className="flex-shrink-0 px-4 py-2 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold rounded-lg transition-colors">
              View plan →
            </Link>
          </div>
        )}
        {debts.active_count === 0 && (
          <div className="bg-slate-900 border border-slate-800 rounded-xl px-5 py-4 flex items-center justify-between">
            <p className="text-slate-400 text-sm">Add your first debt to start your payoff plan.</p>
            <Link to="/debts" className="text-red-400 hover:text-red-300 text-sm font-medium flex-shrink-0 ml-4">Add debt →</Link>
          </div>
        )}

        {/* Recent transactions */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-white font-semibold">Recent Transactions</h2>
            <Link to="/budget" className="text-slate-400 hover:text-white text-sm">Manage →</Link>
          </div>

          {recent_transactions.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-slate-400 text-sm">No transactions yet</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-800">
              {recent_transactions.map(txn => (
                <div key={txn.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="text-slate-200 text-sm">{txn.description}</p>
                    <p className="text-slate-500 text-xs mt-0.5">
                      {new Date(txn.transacted_on + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </p>
                  </div>
                  <span className={`text-sm font-medium ${txn.amount < 0 ? "text-red-400" : "text-emerald-400"}`}>
                    {txn.amount < 0 ? "-" : "+"}{fmtExact(Math.abs(txn.amount))}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

      </main>
    </PageShell>
  )
}
