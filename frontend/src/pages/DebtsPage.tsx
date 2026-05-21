import { useState, useEffect } from "react"
import { Link } from "react-router-dom"
import { TrendingDown, Plus, Pencil, Trash2, ChevronLeft, X, Check, CheckCircle2 } from "lucide-react"
import { PageShell } from "@/components/PageShell"
import {
  listDebts, createDebt, updateDebt, markDebtPaidOff, deleteDebt,
  type Debt as DebtCmd,
} from "@/lib/commands"
import { fmt, fmtExact } from "@/lib/format"
import { inputCls, labelCls } from "@/lib/styles"
import { DEBT_TYPES, GOOD_DEBT_TYPES } from "@/lib/constants"

// ── Types ──────────────────────────────────────────────────────────────────

type Debt = DebtCmd & { currency: string; property_value: number | null }

// ── Helpers ────────────────────────────────────────────────────────────────

function debtTypeLabel(val: string) {
  return DEBT_TYPES.find(t => t.value === val)?.label ?? val
}

function parseDebt(d: Debt): Debt {
  return {
    ...d,
    balance:          Number(d.balance),
    original_balance: Number(d.original_balance),
    interest_rate:    Number(d.interest_rate),
    minimum_payment:  Number(d.minimum_payment),
  }
}

const emptyForm = () => ({
  name: "", debt_type: "credit_card", balance: "", interest_rate: "", minimum_payment: "", lender: "", property_value: "",
})

// ── Debt form ──────────────────────────────────────────────────────────────

function DebtForm({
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
          <label className={labelCls}>Debt name</label>
          <input type="text" required placeholder="e.g. Chase Visa"
            value={form.name} onChange={e => set("name", e.target.value)} className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Type</label>
          <select value={form.debt_type} onChange={e => set("debt_type", e.target.value)}
            className={inputCls + " cursor-pointer"}>
            {DEBT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <div>
          <label className={labelCls}>Balance</label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
            <input type="number" required min="0" step="0.01" placeholder="5,000"
              value={form.balance} onChange={e => set("balance", e.target.value)} className={inputCls + " pl-7"} />
          </div>
        </div>
        <div>
          <label className={labelCls}>APR</label>
          <div className="relative">
            <input type="number" required min="0" max="100" step="0.01" placeholder="22.99"
              value={form.interest_rate} onChange={e => set("interest_rate", e.target.value)} className={inputCls + " pr-7"} />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">%</span>
          </div>
        </div>
        <div>
          <label className={labelCls}>Min. payment</label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
            <input type="number" required min="0" step="0.01" placeholder="150"
              value={form.minimum_payment} onChange={e => set("minimum_payment", e.target.value)} className={inputCls + " pl-7"} />
          </div>
        </div>
      </div>

      <div>
        <label className={labelCls}>Lender <span className="text-slate-500 font-normal">(optional)</span></label>
        <input type="text" placeholder="e.g. Chase Bank"
          value={form.lender} onChange={e => set("lender", e.target.value)} className={inputCls} />
      </div>

      {(GOOD_DEBT_TYPES as readonly string[]).includes(form.debt_type) && (
        <div>
          <label className={labelCls}>Property value <span className="text-slate-500 font-normal">(optional — used to calculate equity)</span></label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
            <input type="number" min="0" step="1000" placeholder="e.g. 420,000"
              value={form.property_value} onChange={e => set("property_value", e.target.value)} className={inputCls + " pl-7"} />
          </div>
        </div>
      )}

      {errors.map((e, i) => <p key={i} className="text-red-400 text-sm">{e}</p>)}

      <div className="flex gap-3 pt-1">
        <button type="button" onClick={onCancel}
          className="flex items-center gap-1.5 px-4 py-2 border border-slate-700 hover:border-slate-600 text-slate-300 text-sm rounded-lg transition-colors">
          <X size={14} /> Cancel
        </button>
        <button type="button" onClick={() => onSave(form)} disabled={saving}
          className="flex items-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors">
          <Check size={14} /> {saving ? "Saving…" : "Save debt"}
        </button>
      </div>
    </div>
  )
}

// ── Debt card ──────────────────────────────────────────────────────────────

function DebtCard({
  debt,
  onEdit,
  onDelete,
  onPaidOff,
}: {
  debt: Debt
  onEdit: () => void
  onDelete: () => void
  onPaidOff: () => void
}) {
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [confirmPaid,   setConfirmPaid]   = useState(false)
  const progress = debt.original_balance > 0
    ? Math.max(0, Math.min(100, ((debt.original_balance - debt.balance) / debt.original_balance) * 100))
    : 0
  const paid = debt.original_balance - debt.balance

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-white font-semibold truncate">{debt.name}</h3>
            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 flex-shrink-0">
              {debtTypeLabel(debt.debt_type)}
            </span>
          </div>
          {debt.lender && <p className="text-slate-500 text-xs mt-0.5">{debt.lender}</p>}
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {!confirmDelete && !confirmPaid && (
            <button onClick={onEdit}
              className="p-1.5 text-slate-500 hover:text-white transition-colors rounded">
              <Pencil size={14} />
            </button>
          )}
          {confirmPaid ? (
            <div className="flex items-center gap-1.5">
              <button onClick={() => setConfirmPaid(false)}
                className="text-xs text-slate-400 hover:text-white px-2 py-1 rounded border border-slate-700 transition-colors">
                Cancel
              </button>
              <button onClick={onPaidOff}
                className="text-xs text-emerald-400 hover:text-emerald-300 px-2 py-1 rounded border border-emerald-800 transition-colors">
                Paid off!
              </button>
            </div>
          ) : confirmDelete ? null : (
            <button onClick={() => { setConfirmPaid(true); setConfirmDelete(false) }}
              className="p-1.5 text-slate-500 hover:text-emerald-400 transition-colors rounded">
              <CheckCircle2 size={14} />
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
          ) : confirmPaid ? null : (
            <button onClick={() => { setConfirmDelete(true); setConfirmPaid(false) }}
              className="p-1.5 text-slate-500 hover:text-red-400 transition-colors rounded">
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Progress bar */}
      <div className="mb-3">
        <div className="flex justify-between text-xs text-slate-400 mb-1">
          <span>{fmtExact(debt.balance)} remaining</span>
          <span>{progress.toFixed(1)}% paid off</span>
        </div>
        <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
          <div className="h-full bg-emerald-600 rounded-full transition-all" style={{ width: `${progress}%` }} />
        </div>
        {paid > 0 && <p className="text-slate-500 text-xs mt-1">{fmt(paid)} paid of {fmt(debt.original_balance)}</p>}
      </div>

      {/* Stats row */}
      <div className={`grid gap-4 pt-3 border-t border-slate-800 ${debt.property_value ? "grid-cols-3" : "grid-cols-2"}`}>
        <div>
          <p className="text-slate-500 text-xs">APR</p>
          <p className="text-white text-sm font-medium">{(debt.interest_rate * 100).toFixed(2)}%</p>
        </div>
        <div>
          <p className="text-slate-500 text-xs">Mo. payment</p>
          <p className="text-white text-sm font-medium">{fmtExact(debt.minimum_payment)}/mo</p>
        </div>
        {debt.property_value && (
          <div>
            <p className="text-slate-500 text-xs">Home equity</p>
            <p className="text-emerald-400 text-sm font-medium">{fmt(Math.max(0, debt.property_value - debt.balance))}</p>
          </div>
        )}
      </div>
    </div>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────

export function DebtsPage() {
  const [debts,        setDebts]        = useState<Debt[]>([])
  const [loading,      setLoading]      = useState(true)
  const [error,        setError]        = useState<string | null>(null)
  const [showAdd,      setShowAdd]      = useState(false)
  const [editingId,    setEditingId]    = useState<number | null>(null)
  const [formSaving,   setFormSaving]   = useState(false)
  const [formErrors,   setFormErrors]   = useState<string[]>([])
  const [celebration,  setCelebration]  = useState<string | null>(null)

  useEffect(() => {
    listDebts()
      .then(ds => { setDebts(ds.map(d => parseDebt(d as Debt))); setLoading(false) })
      .catch(() => { setError("Failed to load debts"); setLoading(false) })
  }, [])

  async function handleAdd(form: ReturnType<typeof emptyForm>) {
    if (!form.name || !form.balance || !form.interest_rate || !form.minimum_payment) {
      setFormErrors(["Please fill in all required fields"]); return
    }
    setFormSaving(true)
    setFormErrors([])
    try {
      const debt = await createDebt({
        name:             form.name,
        debt_type:        form.debt_type,
        balance:          parseFloat(form.balance),
        original_balance: parseFloat(form.balance),
        interest_rate:    parseFloat(form.interest_rate) / 100,
        minimum_payment:  parseFloat(form.minimum_payment),
        lender:           form.lender || null,
        property_value:   form.property_value ? parseFloat(form.property_value) : null,
      })
      setDebts(prev => [parseDebt(debt as Debt), ...prev])
      setShowAdd(false)
    } catch (err) {
      setFormErrors([typeof err === "string" ? err : "Failed to save debt"])
    } finally {
      setFormSaving(false)
    }
  }

  async function handleEdit(id: number, form: ReturnType<typeof emptyForm>) {
    if (!form.name || !form.balance || !form.interest_rate || !form.minimum_payment) {
      setFormErrors(["Please fill in all required fields"]); return
    }
    setFormSaving(true)
    setFormErrors([])
    try {
      const debt = await updateDebt({
        id,
        name:                form.name,
        debt_type:           form.debt_type,
        balance:             parseFloat(form.balance),
        interest_rate:       parseFloat(form.interest_rate) / 100,
        minimum_payment:     parseFloat(form.minimum_payment),
        lender:              form.lender || null,
        property_value:      form.property_value ? parseFloat(form.property_value) : undefined,
        clear_property_value: !form.property_value,
      })
      setDebts(prev => prev.map(d => d.id === id ? parseDebt(debt as Debt) : d))
      setEditingId(null)
    } catch (err) {
      setFormErrors([typeof err === "string" ? err : "Failed to save debt"])
    } finally {
      setFormSaving(false)
    }
  }

  async function handleDelete(id: number) {
    await deleteDebt(id)
    setDebts(prev => prev.filter(d => d.id !== id))
  }

  async function handlePaidOff(id: number) {
    const debt = debts.find(d => d.id === id)
    await markDebtPaidOff(id)
    setDebts(prev => prev.filter(d => d.id !== id))
    if (debt) {
      setCelebration(debt.name)
      setTimeout(() => setCelebration(null), 5000)
    }
  }

  const consumerDebts = debts.filter(d => !(GOOD_DEBT_TYPES as readonly string[]).includes(d.debt_type))
  const goodDebts     = debts.filter(d =>  (GOOD_DEBT_TYPES as readonly string[]).includes(d.debt_type))

  const consumerBalance  = consumerDebts.reduce((s, d) => s + d.balance, 0)
  const consumerMinimums = consumerDebts.reduce((s, d) => s + d.minimum_payment, 0)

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
                <TrendingDown size={20} className="text-red-400" />
                Your Debts
              </h1>
              {consumerDebts.length > 0 && (
                <p className="text-slate-500 text-xs mt-0.5">
                  {fmt(consumerBalance)} consumer · {fmtExact(consumerMinimums)}/mo minimums
                </p>
              )}
            </div>
          </div>
          {!showAdd && (
            <button onClick={() => { setShowAdd(true); setEditingId(null); setFormErrors([]) }}
              className="flex items-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-lg transition-colors">
              <Plus size={15} /> Add debt
            </button>
          )}
        </div>

        {/* Paid-off celebration */}
        {celebration && (
          <div className="mb-6 bg-emerald-900/30 border border-emerald-700/50 rounded-xl px-5 py-4 flex items-center gap-3">
            <CheckCircle2 size={20} className="text-emerald-400 flex-shrink-0" />
            <div>
              <p className="text-emerald-300 font-semibold text-sm">You killed it! 🎉</p>
              <p className="text-emerald-400/80 text-xs mt-0.5"><span className="font-medium">{celebration}</span> is gone. One less enemy.</p>
            </div>
          </div>
        )}

        {/* Add form */}
        {showAdd && (
          <div className="mb-6">
            <p className="text-slate-400 text-sm font-medium mb-3">New debt</p>
            <DebtForm
              initial={emptyForm()}
              onSave={handleAdd}
              onCancel={() => { setShowAdd(false); setFormErrors([]) }}
              saving={formSaving}
              errors={formErrors}
            />
          </div>
        )}

        {/* Loading / error */}
        {loading && <p className="text-slate-400 text-center py-16">Loading…</p>}
        {error   && <p className="text-red-400 text-center py-16">{error}</p>}

        {/* Empty state */}
        {!loading && !error && debts.length === 0 && !showAdd && (
          <div className="text-center py-16">
            <div className="inline-flex items-center justify-center w-14 h-14 bg-red-900/20 rounded-full mb-4">
              <TrendingDown size={24} className="text-red-400" />
            </div>
            <p className="text-slate-400 mb-4">No debts tracked yet</p>
            <button onClick={() => setShowAdd(true)}
              className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-lg transition-colors">
              Add your first debt
            </button>
          </div>
        )}

        {/* Debt list */}
        {!loading && debts.length > 0 && (
          <div className="space-y-8">

            {/* Consumer debt */}
            {consumerDebts.length > 0 && (
              <section>
                <div className="flex items-center gap-2 mb-3">
                  <h2 className="text-sm font-semibold text-red-400 uppercase tracking-wide">Consumer Debt</h2>
                  <span className="text-slate-600 text-xs">· targeted by your attack plan</span>
                </div>
                <div className="space-y-4">
                  {consumerDebts.map(debt => (
                    editingId === debt.id ? (
                      <div key={debt.id}>
                        <p className="text-slate-400 text-sm font-medium mb-3">Editing {debt.name}</p>
                        <DebtForm
                          initial={{
                            name:            debt.name,
                            debt_type:       debt.debt_type,
                            balance:         String(debt.balance),
                            interest_rate:   String((debt.interest_rate * 100).toFixed(2)),
                            minimum_payment: String(debt.minimum_payment),
                            lender:          debt.lender ?? "",
                            property_value:  debt.property_value != null ? String(debt.property_value) : "",
                          }}
                          onSave={form => handleEdit(debt.id, form)}
                          onCancel={() => { setEditingId(null); setFormErrors([]) }}
                          saving={formSaving}
                          errors={formErrors}
                        />
                      </div>
                    ) : (
                      <DebtCard key={debt.id} debt={debt}
                        onEdit={() => { setEditingId(debt.id); setShowAdd(false); setFormErrors([]) }}
                        onDelete={() => handleDelete(debt.id)}
                        onPaidOff={() => handlePaidOff(debt.id)}
                      />
                    )
                  ))}
                </div>
              </section>
            )}

            {/* Good debt (mortgage) */}
            {goodDebts.length > 0 && (
              <section>
                <div className="flex items-center gap-2 mb-3">
                  <h2 className="text-sm font-semibold text-amber-400 uppercase tracking-wide">Mortgage</h2>
                  <span className="text-slate-600 text-xs">· good debt, builds equity</span>
                </div>
                <div className="space-y-4">
                  {goodDebts.map(debt => (
                    editingId === debt.id ? (
                      <div key={debt.id}>
                        <p className="text-slate-400 text-sm font-medium mb-3">Editing {debt.name}</p>
                        <DebtForm
                          initial={{
                            name:            debt.name,
                            debt_type:       debt.debt_type,
                            balance:         String(debt.balance),
                            interest_rate:   String((debt.interest_rate * 100).toFixed(2)),
                            minimum_payment: String(debt.minimum_payment),
                            lender:          debt.lender ?? "",
                            property_value:  debt.property_value != null ? String(debt.property_value) : "",
                          }}
                          onSave={form => handleEdit(debt.id, form)}
                          onCancel={() => { setEditingId(null); setFormErrors([]) }}
                          saving={formSaving}
                          errors={formErrors}
                        />
                      </div>
                    ) : (
                      <DebtCard key={debt.id} debt={debt}
                        onEdit={() => { setEditingId(debt.id); setShowAdd(false); setFormErrors([]) }}
                        onDelete={() => handleDelete(debt.id)}
                        onPaidOff={() => handlePaidOff(debt.id)}
                      />
                    )
                  ))}
                </div>
              </section>
            )}

          </div>
        )}
      </main>
    </PageShell>
  )
}
