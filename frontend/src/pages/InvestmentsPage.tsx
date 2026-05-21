import { useState, useEffect, useMemo } from "react"
import { Link } from "react-router-dom"
import { TrendingUp, Plus, Pencil, Trash2, ChevronLeft, X, Check, Calculator } from "lucide-react"
import { PageShell } from "@/components/PageShell"
import {
  listAccounts, createAccount, updateAccount, deleteAccount,
  type Account,
} from "@/lib/commands"
import { fmt, fmtExact } from "@/lib/format"
import { inputCls, labelCls } from "@/lib/styles"
import { INVESTMENT_ACCOUNT_TYPES, INVESTMENT_ACCOUNT_TYPE_VALUES } from "@/lib/constants"

// ── Helpers ────────────────────────────────────────────────────────────────

function accountTypeLabel(val: string) {
  return INVESTMENT_ACCOUNT_TYPES.find(t => t.value === val)?.label ?? val
}

function isInvestmentAccount(a: Account) {
  return (INVESTMENT_ACCOUNT_TYPE_VALUES as readonly string[]).includes(a.account_type)
}

function calcGrowth(presentValue: number, monthlyContrib: number, annualRate: number, years: number) {
  const r = annualRate / 100 / 12
  const n = years * 12
  if (r === 0) {
    return presentValue + monthlyContrib * n
  }
  const factor = Math.pow(1 + r, n)
  return presentValue * factor + monthlyContrib * ((factor - 1) / r)
}

const emptyForm = () => ({ name: "", account_type: "401k", balance: "" })

// ── Account form ───────────────────────────────────────────────────────────

function AccountForm({
  initial,
  onSave,
  onCancel,
  saving,
  errors,
}: {
  initial: ReturnType<typeof emptyForm>
  onSave: (f: ReturnType<typeof emptyForm>) => void
  onCancel: () => void
  saving: boolean
  errors: string[]
}) {
  const [form, setForm] = useState(initial)
  function set(field: keyof typeof form, val: string) {
    setForm(f => ({ ...f, [field]: val }))
  }

  return (
    <div className="bg-slate-900 border border-slate-700 rounded-xl p-5 space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={labelCls}>Account name</label>
          <input type="text" required placeholder="e.g. Fidelity 401(k)"
            value={form.name} onChange={e => set("name", e.target.value)} className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Type</label>
          <select value={form.account_type} onChange={e => set("account_type", e.target.value)}
            className={inputCls + " cursor-pointer"}>
            {INVESTMENT_ACCOUNT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label className={labelCls}>Current balance</label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
          <input type="number" required min="0" step="0.01" placeholder="42,000"
            value={form.balance} onChange={e => set("balance", e.target.value)} className={inputCls + " pl-7"} />
        </div>
      </div>

      {errors.map((e, i) => <p key={i} className="text-red-400 text-sm">{e}</p>)}

      <div className="flex gap-3 pt-1">
        <button type="button" onClick={onCancel}
          className="flex items-center gap-1.5 px-4 py-2 border border-slate-700 hover:border-slate-600 text-slate-300 text-sm rounded-lg transition-colors">
          <X size={14} /> Cancel
        </button>
        <button type="button" onClick={() => onSave(form)} disabled={saving}
          className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors">
          <Check size={14} /> {saving ? "Saving…" : "Save account"}
        </button>
      </div>
    </div>
  )
}

// ── Account card ───────────────────────────────────────────────────────────

function AccountCard({
  account,
  onEdit,
  onDelete,
}: {
  account: Account
  onEdit: () => void
  onDelete: () => void
}) {
  const [confirmDelete, setConfirmDelete] = useState(false)

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex items-center justify-between gap-4">
      <div className="min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <h3 className="text-white font-semibold truncate">{account.name}</h3>
          <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 flex-shrink-0">
            {accountTypeLabel(account.account_type)}
          </span>
        </div>
        <p className="text-emerald-400 font-bold text-lg mt-1">{fmtExact(account.balance)}</p>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        {!confirmDelete && (
          <button onClick={onEdit} className="p-1.5 text-slate-500 hover:text-white transition-colors rounded">
            <Pencil size={14} />
          </button>
        )}
        {confirmDelete ? (
          <div className="flex items-center gap-1.5">
            <button onClick={() => setConfirmDelete(false)}
              className="text-xs text-slate-400 hover:text-white px-2 py-1 rounded border border-slate-700 transition-colors">
              Cancel
            </button>
            <button onClick={onDelete}
              className="text-xs text-red-400 hover:text-red-300 px-2 py-1 rounded border border-red-800 transition-colors">
              Delete
            </button>
          </div>
        ) : (
          <button onClick={() => setConfirmDelete(true)} className="p-1.5 text-slate-500 hover:text-red-400 transition-colors rounded">
            <Trash2 size={14} />
          </button>
        )}
      </div>
    </div>
  )
}

// ── Growth calculator ──────────────────────────────────────────────────────

function GrowthCalculator({ accounts }: { accounts: Account[] }) {
  const [startBalance, setStartBalance] = useState("0")
  const [monthly,      setMonthly]      = useState("500")
  const [rate,         setRate]         = useState("7")
  const [years,        setYears]        = useState("30")
  const [loadedFrom,   setLoadedFrom]   = useState<number | null>(null)

  const pv      = Math.max(0, parseFloat(startBalance)  || 0)
  const contrib = Math.max(0, parseFloat(monthly)        || 0)
  const r       = Math.max(0, parseFloat(rate)           || 0)
  const yrs     = Math.max(1, Math.min(50, parseInt(years) || 30))

  const totalContribs = contrib * yrs * 12
  const futureValue   = calcGrowth(pv, contrib, r, yrs)
  const growth        = futureValue - pv - totalContribs

  const milestones = useMemo(() => {
    return [10, 20, 30].filter(y => y <= yrs || y === yrs).map(y => ({
      y,
      fv: calcGrowth(pv, contrib, r, y),
    }))
  }, [pv, contrib, r, yrs])

  function loadAccount(a: Account) {
    setStartBalance(String(a.balance))
    setLoadedFrom(a.id)
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-5">
      <div className="flex items-center gap-2 mb-1">
        <Calculator size={18} className="text-emerald-400" />
        <h2 className="text-white font-semibold">Growth Calculator</h2>
      </div>

      {/* Load from account */}
      {accounts.length > 0 && (
        <div>
          <p className="text-slate-500 text-xs mb-2">Pre-fill from account:</p>
          <div className="flex flex-wrap gap-2">
            {accounts.map(a => (
              <button key={a.id} onClick={() => loadAccount(a)}
                className={`text-xs px-3 py-1.5 rounded-lg border transition-colors ${
                  loadedFrom === a.id
                    ? "bg-emerald-900/40 border-emerald-700 text-emerald-300"
                    : "border-slate-700 text-slate-400 hover:border-slate-500 hover:text-white"
                }`}>
                {a.name} ({fmtExact(a.balance)})
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Inputs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div>
          <label className={labelCls}>Starting balance</label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
            <input type="number" min="0" step="100" value={startBalance}
              onChange={e => { setStartBalance(e.target.value); setLoadedFrom(null) }}
              className={inputCls + " pl-7"} />
          </div>
        </div>
        <div>
          <label className={labelCls}>Monthly contrib.</label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
            <input type="number" min="0" step="50" value={monthly}
              onChange={e => setMonthly(e.target.value)} className={inputCls + " pl-7"} />
          </div>
        </div>
        <div>
          <label className={labelCls}>Avg. annual return</label>
          <div className="relative">
            <input type="number" min="0" max="30" step="0.5" value={rate}
              onChange={e => setRate(e.target.value)} className={inputCls + " pr-7"} />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">%</span>
          </div>
        </div>
        <div>
          <label className={labelCls}>Years</label>
          <input type="number" min="1" max="50" step="1" value={years}
            onChange={e => setYears(e.target.value)} className={inputCls} />
        </div>
      </div>

      {/* Results */}
      <div className="bg-slate-950 rounded-xl p-5 space-y-4">
        <div className="text-center">
          <p className="text-slate-400 text-sm">Projected value in {yrs} year{yrs !== 1 ? "s" : ""}</p>
          <p className="text-emerald-400 text-4xl font-bold mt-1">{fmt(futureValue)}</p>
        </div>

        <div className="grid grid-cols-3 gap-4 pt-3 border-t border-slate-800">
          <div className="text-center">
            <p className="text-slate-500 text-xs">Starting balance</p>
            <p className="text-white text-sm font-semibold mt-0.5">{fmt(pv)}</p>
          </div>
          <div className="text-center">
            <p className="text-slate-500 text-xs">Total contributed</p>
            <p className="text-white text-sm font-semibold mt-0.5">{fmt(totalContribs)}</p>
          </div>
          <div className="text-center">
            <p className="text-slate-500 text-xs">Investment gains</p>
            <p className="text-emerald-400 text-sm font-semibold mt-0.5">{fmt(growth)}</p>
          </div>
        </div>

        {/* Growth bar */}
        {futureValue > 0 && (
          <div>
            <div className="h-3 bg-slate-800 rounded-full overflow-hidden flex">
              <div className="h-full bg-blue-600" style={{ width: `${(pv / futureValue) * 100}%` }} />
              <div className="h-full bg-slate-500" style={{ width: `${(totalContribs / futureValue) * 100}%` }} />
              <div className="h-full bg-emerald-500" style={{ width: `${Math.max(0, growth / futureValue) * 100}%` }} />
            </div>
            <div className="flex gap-4 mt-2">
              <span className="flex items-center gap-1.5 text-xs text-slate-400">
                <span className="w-2.5 h-2.5 rounded-sm bg-blue-600 flex-shrink-0" />Starting
              </span>
              <span className="flex items-center gap-1.5 text-xs text-slate-400">
                <span className="w-2.5 h-2.5 rounded-sm bg-slate-500 flex-shrink-0" />Contributions
              </span>
              <span className="flex items-center gap-1.5 text-xs text-slate-400">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 flex-shrink-0" />Growth
              </span>
            </div>
          </div>
        )}

        {/* Milestones */}
        {milestones.length > 1 && (
          <div className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-800">
            {milestones.map(m => (
              <div key={m.y} className="text-center bg-slate-900 rounded-lg p-3">
                <p className="text-slate-500 text-xs">{m.y}yr</p>
                <p className="text-white text-sm font-semibold mt-0.5">{fmt(m.fv)}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <p className="text-slate-600 text-xs">Assumes constant annual return compounded monthly. Does not account for taxes, fees, or inflation.</p>
    </div>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────

export function InvestmentsPage() {
  const [accounts,    setAccounts]    = useState<Account[]>([])
  const [loading,     setLoading]     = useState(true)
  const [error,       setError]       = useState<string | null>(null)
  const [showAdd,     setShowAdd]     = useState(false)
  const [editingId,   setEditingId]   = useState<number | null>(null)
  const [formSaving,  setFormSaving]  = useState(false)
  const [formErrors,  setFormErrors]  = useState<string[]>([])

  useEffect(() => {
    listAccounts()
      .then(all => {
        setAccounts(all.filter(isInvestmentAccount))
        setLoading(false)
      })
      .catch(() => { setError("Failed to load accounts"); setLoading(false) })
  }, [])

  const totalPortfolio = accounts.reduce((s, a) => s + a.balance, 0)

  async function handleAdd(form: ReturnType<typeof emptyForm>) {
    if (!form.name || !form.balance) {
      setFormErrors(["Name and balance are required"]); return
    }
    setFormSaving(true); setFormErrors([])
    try {
      const acc = await createAccount({
        name: form.name,
        account_type: form.account_type,
        balance: parseFloat(form.balance),
      })
      setAccounts(prev => [acc, ...prev])
      setShowAdd(false)
    } catch (err) {
      setFormErrors([typeof err === "string" ? err : "Failed to save account"])
    } finally {
      setFormSaving(false)
    }
  }

  async function handleEdit(id: number, form: ReturnType<typeof emptyForm>) {
    if (!form.name || !form.balance) {
      setFormErrors(["Name and balance are required"]); return
    }
    setFormSaving(true); setFormErrors([])
    try {
      const acc = await updateAccount({ id, name: form.name, account_type: form.account_type, balance: parseFloat(form.balance) })
      setAccounts(prev => prev.map(a => a.id === id ? acc : a))
      setEditingId(null)
    } catch (err) {
      setFormErrors([typeof err === "string" ? err : "Failed to save account"])
    } finally {
      setFormSaving(false)
    }
  }

  async function handleDelete(id: number) {
    await deleteAccount(id)
    setAccounts(prev => prev.filter(a => a.id !== id))
  }

  return (
    <PageShell>
      <main className="max-w-3xl mx-auto px-4 py-8 pb-24 sm:pb-8">

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Link to="/dashboard" className="text-slate-500 hover:text-white transition-colors">
              <ChevronLeft size={20} />
            </Link>
            <div>
              <h1 className="text-white font-bold text-xl flex items-center gap-2">
                <TrendingUp size={20} className="text-emerald-400" />
                Investments
              </h1>
              {accounts.length > 0 && (
                <p className="text-slate-500 text-xs mt-0.5">
                  {fmt(totalPortfolio)} across {accounts.length} account{accounts.length !== 1 ? "s" : ""}
                </p>
              )}
            </div>
          </div>
          {!showAdd && (
            <button onClick={() => { setShowAdd(true); setEditingId(null); setFormErrors([]) }}
              className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg transition-colors">
              <Plus size={15} /> Add account
            </button>
          )}
        </div>

        {/* Add form */}
        {showAdd && (
          <div className="mb-6">
            <p className="text-slate-400 text-sm font-medium mb-3">New investment account</p>
            <AccountForm
              initial={emptyForm()}
              onSave={handleAdd}
              onCancel={() => { setShowAdd(false); setFormErrors([]) }}
              saving={formSaving}
              errors={formErrors}
            />
          </div>
        )}

        {loading && <p className="text-slate-400 text-center py-16">Loading…</p>}
        {error   && <p className="text-red-400 text-center py-16">{error}</p>}

        {/* Empty state */}
        {!loading && !error && accounts.length === 0 && !showAdd && (
          <div className="text-center py-12">
            <div className="inline-flex items-center justify-center w-14 h-14 bg-emerald-900/20 rounded-full mb-4">
              <TrendingUp size={24} className="text-emerald-400" />
            </div>
            <p className="text-slate-400 mb-1">No investment accounts yet</p>
            <p className="text-slate-600 text-sm mb-5">Add your 401(k), IRA, brokerage, and more to track your portfolio.</p>
            <button onClick={() => setShowAdd(true)}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg transition-colors">
              Add your first account
            </button>
          </div>
        )}

        {/* Accounts list */}
        {!loading && accounts.length > 0 && (
          <section className="mb-6 space-y-3">
            <h2 className="text-sm font-semibold text-emerald-400 uppercase tracking-wide">Portfolio</h2>
            {accounts.map(acc => (
              editingId === acc.id ? (
                <div key={acc.id}>
                  <p className="text-slate-400 text-sm font-medium mb-3">Editing {acc.name}</p>
                  <AccountForm
                    initial={{ name: acc.name, account_type: acc.account_type, balance: String(acc.balance) }}
                    onSave={form => handleEdit(acc.id, form)}
                    onCancel={() => { setEditingId(null); setFormErrors([]) }}
                    saving={formSaving}
                    errors={formErrors}
                  />
                </div>
              ) : (
                <AccountCard key={acc.id} account={acc}
                  onEdit={() => { setEditingId(acc.id); setShowAdd(false); setFormErrors([]) }}
                  onDelete={() => handleDelete(acc.id)}
                />
              )
            ))}
          </section>
        )}

        {/* Growth calculator — always visible */}
        {!loading && !error && (
          <GrowthCalculator accounts={accounts} />
        )}

      </main>
    </PageShell>
  )
}
