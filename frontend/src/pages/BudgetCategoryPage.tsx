import { useState, useEffect, useCallback } from "react"
import { useParams, useSearchParams, Link } from "react-router-dom"
import { ChevronLeft, Plus, Trash2, Pencil, X, Check } from "lucide-react"
import { PageShell } from "@/components/PageShell"
import {
  listBudgetLimits, createBudgetLimit, updateBudgetLimit,
  listTransactions, createTransaction, deleteTransaction,
  listAccounts, createAccount,
  type Transaction, type Account, type BudgetBucket,
} from "@/lib/commands"
import { fmt, fmtExact, currentMonth } from "@/lib/format"
import { inputCls } from "@/lib/styles"

// ── Helpers ────────────────────────────────────────────────────────────────

function todayISO() {
  return new Date().toISOString().split("T")[0]
}

async function ensureAccount(accounts: Account[]): Promise<number> {
  if (accounts.length > 0) return accounts[0].id
  const created = await createAccount({ name: "Cash", account_type: "checking", balance: 0 })
  return created.id
}

// ── Transaction form ───────────────────────────────────────────────────────

function TransactionForm({
  categoryId,
  accounts,
  onSave,
  onCancel,
}: {
  categoryId: number
  accounts: Account[]
  onSave: (txn: Transaction) => void
  onCancel: () => void
}) {
  const [description, setDescription] = useState("")
  const [amount,      setAmount]      = useState("")
  const [date,        setDate]        = useState(todayISO())
  const [accountId,   setAccountId]   = useState<number>(accounts[0]?.id ?? 0)
  const [saving,      setSaving]      = useState(false)
  const [error,       setError]       = useState("")

  async function handleSave() {
    const amt = parseFloat(amount)
    if (!description.trim() || isNaN(amt) || amt <= 0 || !date) {
      setError("Description, amount, and date are required"); return
    }
    setSaving(true)
    setError("")
    try {
      const resolvedAccountId = accountId || await ensureAccount(accounts)
      const txn = await createTransaction({
        description,
        amount:        -Math.abs(amt),
        transacted_on: date,
        category_id:   categoryId,
        account_id:    resolvedAccountId,
      })
      onSave(txn)
    } catch (err) {
      setError(typeof err === "string" ? err : "Something went wrong")
    } finally { setSaving(false) }
  }

  return (
    <div className="bg-slate-900 border border-slate-700 rounded-xl p-5 space-y-3">
      <div>
        <label className="block text-xs text-slate-400 mb-1">Description</label>
        <input type="text" placeholder="e.g. Grocery run" value={description}
          onChange={e => setDescription(e.target.value)} className={inputCls} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-slate-400 mb-1">Amount</label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
            <input type="number" min="0.01" step="0.01" placeholder="42.50" value={amount}
              onChange={e => setAmount(e.target.value)} className={inputCls + " pl-7"} />
          </div>
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1">Date</label>
          <input type="date" value={date} onChange={e => setDate(e.target.value)} className={inputCls} />
        </div>
      </div>
      {accounts.length > 1 && (
        <div>
          <label className="block text-xs text-slate-400 mb-1">Account</label>
          <select value={accountId} onChange={e => setAccountId(Number(e.target.value))}
            className={inputCls + " cursor-pointer"}>
            {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </div>
      )}
      {error && <p className="text-red-400 text-xs">{error}</p>}
      <div className="flex gap-2 pt-1">
        <button onClick={onCancel}
          className="flex items-center gap-1.5 px-4 py-2 border border-slate-700 hover:border-slate-600 text-slate-300 text-sm rounded-lg transition-colors">
          <X size={14} /> Cancel
        </button>
        <button onClick={handleSave} disabled={saving}
          className="flex items-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors">
          <Check size={14} /> {saving ? "Saving…" : "Add expense"}
        </button>
      </div>
    </div>
  )
}

// ── Transaction row ────────────────────────────────────────────────────────

function TxnRow({ txn, onDelete }: { txn: Transaction; onDelete: () => void }) {
  const [confirm, setConfirm] = useState(false)
  return (
    <div className="flex items-center justify-between py-3 border-b border-slate-800 last:border-0">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="text-slate-200 text-sm truncate">{txn.description ?? "—"}</p>
          {txn.pending && (
            <span className="text-xs px-1.5 py-0.5 rounded-full bg-amber-900/40 text-amber-400 flex-shrink-0">pending</span>
          )}
        </div>
        <p className="text-slate-500 text-xs mt-0.5">
          {new Date(txn.transacted_on + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}
        </p>
      </div>
      <div className="flex items-center gap-3 ml-3 flex-shrink-0">
        <span className="text-red-400 font-medium text-sm">{fmtExact(Math.abs(txn.amount))}</span>
        {confirm ? (
          <div className="flex items-center gap-1.5">
            <button onClick={() => setConfirm(false)}
              className="text-xs text-slate-400 hover:text-white px-2 py-1 rounded border border-slate-700 transition-colors">Cancel</button>
            <button onClick={onDelete}
              className="text-xs text-red-400 hover:text-red-300 px-2 py-1 rounded border border-red-800 transition-colors">Delete</button>
          </div>
        ) : (
          <button onClick={() => setConfirm(true)}
            className="p-1.5 text-slate-600 hover:text-red-400 transition-colors rounded">
            <Trash2 size={14} />
          </button>
        )}
      </div>
    </div>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────

export function BudgetCategoryPage() {
  const { categoryId }   = useParams<{ categoryId: string }>()
  const [searchParams]   = useSearchParams()
  const month            = searchParams.get("month") ?? currentMonth()

  const [bucket,       setBucket]       = useState<BudgetBucket | null>(null)
  const [categoryName, setCategoryName] = useState("")
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [accounts,     setAccounts]     = useState<Account[]>([])
  const [loading,      setLoading]      = useState(true)
  const [error,        setError]        = useState<string | null>(null)
  const [showAdd,      setShowAdd]      = useState(false)
  const [editingLimit, setEditingLimit] = useState(false)
  const [limitInput,   setLimitInput]   = useState("")
  const [savingLimit,  setSavingLimit]  = useState(false)

  const load = useCallback(() => {
    if (!categoryId) return
    setLoading(true)
    Promise.all([
      listBudgetLimits(),
      listTransactions({ category_id: Number(categoryId), month }),
      listAccounts(),
    ]).then(([limits, txns, accts]) => {
      const bl = limits.find(l => l.category_id === Number(categoryId)) ?? null
      setBucket(bl)
      setCategoryName(bl?.category_name ?? "")
      setTransactions(txns)
      setAccounts(accts)
      setLoading(false)
    }).catch(() => { setError("Failed to load"); setLoading(false) })
  }, [categoryId, month])

  useEffect(() => { load() }, [load])

  const spent     = transactions.filter(t => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0)
  const limit     = bucket?.amount ?? 0
  const pct       = limit > 0 ? Math.min((spent / limit) * 100, 100) : 0
  const over      = spent > limit && limit > 0
  const remaining = Math.max(limit - spent, 0)

  async function handleDelete(id: number) {
    await deleteTransaction(id)
    setTransactions(prev => prev.filter(t => t.id !== id))
  }

  async function saveLimit() {
    const amt = parseFloat(limitInput)
    if (isNaN(amt) || amt <= 0) return
    setSavingLimit(true)
    try {
      if (bucket) {
        await updateBudgetLimit(bucket.id, amt)
        setBucket(prev => prev ? { ...prev, amount: amt } : prev)
      } else {
        const created = await createBudgetLimit({ category_id: Number(categoryId), amount: amt })
        setBucket(created)
        setCategoryName(created.category_name)
      }
      setEditingLimit(false)
    } finally { setSavingLimit(false) }
  }

  if (loading || error) return <PageShell loading={loading} error={error} />

  const monthDisplay = new Date(`${month}-01T00:00:00`).toLocaleDateString("en-US", { month: "long", year: "numeric" })

  return (
    <PageShell>
      <main className="max-w-2xl mx-auto px-4 py-8 pb-24 sm:pb-8">

        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <Link to="/budget" className="text-slate-500 hover:text-white transition-colors">
            <ChevronLeft size={20} />
          </Link>
          <div>
            <h1 className="text-white font-bold text-xl">{categoryName || "Category"}</h1>
            <p className="text-slate-500 text-xs">{monthDisplay}</p>
          </div>
        </div>

        {/* Bucket summary */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 mb-6">
          {limit > 0 ? (
            <>
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="text-slate-400 text-xs uppercase tracking-wide mb-1">Monthly bucket</p>
                  <div className="flex items-baseline gap-2">
                    <span className={`text-2xl font-bold ${over ? "text-red-400" : "text-white"}`}>{fmtExact(spent)}</span>
                    <span className="text-slate-500 text-sm">of {fmt(limit)}</span>
                  </div>
                </div>
                <div className="text-right">
                  {over ? (
                    <p className="text-red-400 font-semibold">{fmtExact(spent - limit)} over</p>
                  ) : (
                    <p className="text-emerald-400 font-semibold">{fmt(remaining)} left</p>
                  )}
                  <button onClick={() => { setEditingLimit(true); setLimitInput(String(limit)) }}
                    className="text-xs text-slate-500 hover:text-slate-300 flex items-center gap-1 mt-1 ml-auto transition-colors">
                    <Pencil size={10} /> Edit limit
                  </button>
                </div>
              </div>
              <div className="h-3 bg-slate-800 rounded-full overflow-hidden">
                <div className={`h-full rounded-full transition-all ${over ? "bg-red-500" : pct > 80 ? "bg-amber-500" : "bg-emerald-500"}`}
                  style={{ width: `${pct}%` }} />
              </div>
            </>
          ) : (
            <div className="flex items-center justify-between">
              <p className="text-slate-400 text-sm">No budget limit set for this category.</p>
              <button onClick={() => { setEditingLimit(true); setLimitInput("") }}
                className="text-xs text-red-400 hover:text-red-300 transition-colors">Set limit →</button>
            </div>
          )}

          {editingLimit && (
            <div className="mt-4 pt-4 border-t border-slate-800 flex items-center gap-3">
              <div className="relative flex-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
                <input type="number" min="1" step="1" placeholder="500" value={limitInput}
                  onChange={e => setLimitInput(e.target.value)} autoFocus
                  className="w-full pl-7 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-500" />
              </div>
              <button onClick={() => setEditingLimit(false)}
                className="px-3 py-2 border border-slate-700 text-slate-400 text-sm rounded-lg hover:border-slate-600 transition-colors">Cancel</button>
              <button onClick={saveLimit} disabled={savingLimit}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors">
                {savingLimit ? "Saving…" : "Save"}
              </button>
            </div>
          )}
        </div>

        {/* Transactions */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-white font-semibold text-sm">Expenses this month</h2>
            {!showAdd && (
              <button onClick={() => setShowAdd(true)}
                className="flex items-center gap-1.5 text-sm text-red-400 hover:text-red-300 font-medium transition-colors">
                <Plus size={15} /> Add expense
              </button>
            )}
          </div>

          {showAdd && (
            <div className="mb-4">
              <TransactionForm
                categoryId={Number(categoryId)}
                accounts={accounts}
                onSave={txn => { setTransactions(prev => [txn, ...prev]); setShowAdd(false) }}
                onCancel={() => setShowAdd(false)}
              />
            </div>
          )}

          {transactions.length === 0 && !showAdd ? (
            <div className="text-center py-8">
              <p className="text-slate-500 text-sm mb-3">No expenses logged this month.</p>
              <button onClick={() => setShowAdd(true)}
                className="text-red-400 hover:text-red-300 text-sm font-medium transition-colors">
                Log your first expense →
              </button>
            </div>
          ) : (
            <div>
              {transactions.map(txn => (
                <TxnRow key={txn.id} txn={txn} onDelete={() => handleDelete(txn.id)} />
              ))}
              <div className="flex justify-between text-xs text-slate-500 pt-3 mt-1">
                <span>{transactions.length} expense{transactions.length !== 1 ? "s" : ""}</span>
                <span className="font-medium text-slate-300">{fmtExact(spent)} total</span>
              </div>
            </div>
          )}
        </div>

      </main>
    </PageShell>
  )
}
