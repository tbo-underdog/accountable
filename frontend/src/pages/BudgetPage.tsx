import { useState, useEffect } from "react"
import { Link } from "react-router-dom"
import { ChevronLeft, ChevronRight, Plus, Wallet, Trash2 } from "lucide-react"
import { PageShell } from "@/components/PageShell"
import {
  listBudgetLimits, createBudgetLimit, deleteBudgetLimit,
  listCategories, createCategory, listTransactions,
  type BudgetBucket, type Category,
} from "@/lib/commands"
import { fmt, fmtExact, currentMonth, monthLabel } from "@/lib/format"

function prevMonth(ym: string) {
  const [y, m] = ym.split("-").map(Number)
  const d = new Date(y, m - 2, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
}

function nextMonth(ym: string) {
  const [y, m] = ym.split("-").map(Number)
  const d = new Date(y, m, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
}

// ── Add bucket form ────────────────────────────────────────────────────────

function AddBucketForm({
  categories,
  existingCategoryIds,
  onSave,
  onCancel,
  onCategoryCreated,
}: {
  categories: Category[]
  existingCategoryIds: Set<number>
  onSave: (bucket: BudgetBucket) => void
  onCancel: () => void
  onCategoryCreated: (cat: Category) => void
}) {
  const available    = categories.filter(c => !existingCategoryIds.has(c.id))
  const [useNew,     setUseNew]     = useState(available.length === 0)
  const [categoryId, setCategoryId] = useState(available[0]?.id ?? 0)
  const [newName,    setNewName]    = useState("")
  const [amount,     setAmount]     = useState("")
  const [saving,     setSaving]     = useState(false)
  const [error,      setError]      = useState("")

  async function handleSave() {
    const amt = parseFloat(amount)
    if (isNaN(amt) || amt <= 0) { setError("Enter a positive monthly limit"); return }

    setSaving(true)
    setError("")
    try {
      let catId = categoryId
      if (useNew) {
        if (!newName.trim()) { setError("Enter a category name"); setSaving(false); return }
        const cat = await createCategory(newName.trim())
        onCategoryCreated(cat)
        catId = cat.id
      } else if (!catId) {
        setError("Pick a category"); setSaving(false); return
      }
      const bucket = await createBudgetLimit({ category_id: catId, amount: amt })
      onSave(bucket)
    } catch (err) {
      setError(typeof err === "string" ? err : "Something went wrong")
    } finally { setSaving(false) }
  }

  if (available.length === 0 && !useNew) setUseNew(true)

  return (
    <div className="bg-slate-900 border border-slate-700 rounded-xl p-5 space-y-4">
      <p className="text-white font-semibold text-sm">New budget bucket</p>

      {/* Category picker */}
      <div>
        <label className="block text-xs text-slate-400 mb-1">Category</label>
        {!useNew && available.length > 0 ? (
          <div className="flex gap-2">
            <select value={categoryId} onChange={e => setCategoryId(Number(e.target.value))}
              className="flex-1 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-500 cursor-pointer">
              {available.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <button onClick={() => setUseNew(true)}
              className="text-xs text-slate-400 hover:text-white px-3 py-2 border border-slate-700 rounded-lg transition-colors whitespace-nowrap">
              + New
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <input type="text" placeholder="e.g. Groceries" autoFocus value={newName}
              onChange={e => setNewName(e.target.value)}
              className="flex-1 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-500" />
            {available.length > 0 && (
              <button onClick={() => setUseNew(false)}
                className="text-xs text-slate-400 hover:text-white px-3 py-2 border border-slate-700 rounded-lg transition-colors whitespace-nowrap">
                Existing
              </button>
            )}
          </div>
        )}
      </div>

      {/* Amount */}
      <div>
        <label className="block text-xs text-slate-400 mb-1">Monthly limit</label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
          <input type="number" min="1" step="1" placeholder="500"
            value={amount} onChange={e => setAmount(e.target.value)}
            className="w-full pl-7 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-500" />
        </div>
      </div>

      {error && <p className="text-red-400 text-xs">{error}</p>}
      <div className="flex gap-2">
        <button onClick={onCancel} className="px-4 py-2 border border-slate-700 text-slate-300 text-sm rounded-lg hover:border-slate-600 transition-colors">Cancel</button>
        <button onClick={handleSave} disabled={saving}
          className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors">
          {saving ? "Saving…" : "Add bucket"}
        </button>
      </div>
    </div>
  )
}

// ── Bucket card ────────────────────────────────────────────────────────────

function BucketCard({
  bucket,
  spent,
  month,
  onDelete,
}: {
  bucket: BudgetBucket
  spent: number
  month: string
  onDelete: () => void
}) {
  const [confirmDelete, setConfirmDelete] = useState(false)
  const pct       = bucket.amount > 0 ? Math.min((spent / bucket.amount) * 100, 100) : 0
  const over      = spent > bucket.amount
  const remaining = Math.max(bucket.amount - spent, 0)

  return (
    <div className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl p-5 flex flex-col gap-3 transition-colors group relative">
      <div className="flex items-start justify-between">
        <Link to={`/budget/${bucket.category_id}?month=${month}`} className="flex-1 min-w-0">
          <p className="text-white font-semibold text-sm group-hover:text-red-300 transition-colors">{bucket.category_name}</p>
          <p className="text-slate-500 text-xs mt-0.5">{fmt(bucket.amount)}/mo limit</p>
        </Link>
        <div className="flex items-center gap-1.5 flex-shrink-0 ml-2">
          {confirmDelete ? (
            <>
              <button onClick={(e) => { e.stopPropagation(); setConfirmDelete(false) }}
                className="text-xs text-slate-400 hover:text-white px-2 py-1 rounded border border-slate-700 transition-colors">
                Cancel
              </button>
              <button onClick={(e) => { e.stopPropagation(); onDelete() }}
                className="text-xs text-red-400 hover:text-red-300 px-2 py-1 rounded border border-red-800 transition-colors">
                Delete
              </button>
            </>
          ) : (
            <>
              <button onClick={(e) => { e.stopPropagation(); setConfirmDelete(true) }}
                className="p-1.5 text-slate-600 hover:text-red-400 transition-colors rounded opacity-0 group-hover:opacity-100">
                <Trash2 size={13} />
              </button>
              <Link to={`/budget/${bucket.category_id}?month=${month}`}>
                <ChevronRight size={16} className="text-slate-600 group-hover:text-slate-400 transition-colors" />
              </Link>
            </>
          )}
        </div>
      </div>

      <div>
        <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
          <div className={`h-full rounded-full transition-all ${over ? "bg-red-500" : pct > 80 ? "bg-amber-500" : "bg-emerald-500"}`}
            style={{ width: `${pct}%` }} />
        </div>
        <div className="flex justify-between text-xs mt-1.5">
          <span className={over ? "text-red-400 font-medium" : "text-slate-400"}>
            {fmtExact(spent)} spent
          </span>
          <span className={over ? "text-red-400 font-medium" : "text-emerald-500"}>
            {over ? `${fmtExact(spent - bucket.amount)} over` : `${fmt(remaining)} left`}
          </span>
        </div>
      </div>
    </div>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────

export function BudgetPage() {
  const [month,      setMonth]      = useState(currentMonth())
  const [buckets,    setBuckets]    = useState<BudgetBucket[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [spendMap,   setSpendMap]   = useState<Record<number, number>>({})
  const [loading,    setLoading]    = useState(true)
  const [error,      setError]      = useState<string | null>(null)
  const [showAdd,    setShowAdd]    = useState(false)

  useEffect(() => {
    setLoading(true)
    Promise.all([
      listBudgetLimits(),
      listCategories(),
      listTransactions({ month }),
    ]).then(([limits, cats, txns]) => {
      setBuckets(limits)
      setCategories(cats)
      const map: Record<number, number> = {}
      for (const t of txns) {
        if (t.category_id !== null && t.amount < 0) {
          map[t.category_id] = (map[t.category_id] ?? 0) + Math.abs(t.amount)
        }
      }
      setSpendMap(map)
      setLoading(false)
    }).catch(() => { setError("Failed to load budget"); setLoading(false) })
  }, [month])

  async function handleDeleteBucket(id: number) {
    await deleteBudgetLimit(id)
    setBuckets(prev => prev.filter(b => b.id !== id))
  }

  const totalLimit = buckets.reduce((s, b) => s + b.amount, 0)
  const totalSpent = buckets.reduce((s, b) => s + (spendMap[b.category_id] ?? 0), 0)
  const existingIds = new Set(buckets.map(b => b.category_id))

  return (
    <PageShell>
      <main className="max-w-4xl mx-auto px-4 py-8 pb-24 sm:pb-8">

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Link to="/dashboard" className="text-slate-500 hover:text-white transition-colors">
              <ChevronLeft size={20} />
            </Link>
            <div>
              <h1 className="text-white font-bold text-xl flex items-center gap-2">
                <Wallet size={20} className="text-amber-400" />
                Budget
              </h1>
              {buckets.length > 0 && (
                <p className="text-slate-500 text-xs mt-0.5">
                  {fmtExact(totalSpent)} of {fmt(totalLimit)} spent this month
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3">
            {/* Month navigation */}
            <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg px-1">
              <button onClick={() => setMonth(prevMonth(month))}
                className="p-1.5 text-slate-400 hover:text-white transition-colors">
                <ChevronLeft size={16} />
              </button>
              <span className="text-slate-300 text-sm px-1 min-w-32 text-center">{monthLabel(month)}</span>
              <button onClick={() => setMonth(nextMonth(month))}
                disabled={month >= currentMonth()}
                className="p-1.5 text-slate-400 hover:text-white disabled:opacity-30 transition-colors">
                <ChevronRight size={16} />
              </button>
            </div>
            {!showAdd && (
              <button onClick={() => setShowAdd(true)}
                className="flex items-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-lg transition-colors">
                <Plus size={15} /> Add bucket
              </button>
            )}
          </div>
        </div>

        {/* Add bucket form */}
        {showAdd && (
          <div className="mb-6">
            <AddBucketForm
              categories={categories}
              existingCategoryIds={existingIds}
              onSave={bucket => { setBuckets(prev => [...prev, bucket].sort((a, b) => a.category_name.localeCompare(b.category_name))); setShowAdd(false) }}
              onCancel={() => setShowAdd(false)}
              onCategoryCreated={cat => setCategories(prev => [...prev, cat])}
            />
          </div>
        )}

        {loading && <p className="text-slate-400 text-center py-16">Loading…</p>}
        {error   && <p className="text-red-400 text-center py-16">{error}</p>}

        {!loading && !error && buckets.length === 0 && !showAdd && (
          <div className="text-center py-16">
            <div className="inline-flex items-center justify-center w-14 h-14 bg-amber-900/20 rounded-full mb-4">
              <Wallet size={24} className="text-amber-400" />
            </div>
            <p className="text-slate-400 mb-4">No budget buckets yet</p>
            <button onClick={() => setShowAdd(true)}
              className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-lg transition-colors">
              Create your first bucket
            </button>
          </div>
        )}

        {!loading && buckets.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {buckets.map(bucket => (
              <BucketCard key={bucket.id} bucket={bucket} spent={spendMap[bucket.category_id] ?? 0} month={month}
                onDelete={() => handleDeleteBucket(bucket.id)} />
            ))}
          </div>
        )}

      </main>
    </PageShell>
  )
}
