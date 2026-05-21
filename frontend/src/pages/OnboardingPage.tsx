import { useState, useEffect } from "react"
import { TrendingDown, ArrowRight, Check, ChevronRight, Plus, Info } from "lucide-react"
import { updateSettings, createDebt, createCategory, createBudgetLimit } from "@/lib/commands"
import { inputCls } from "@/lib/styles"
import { DEBT_TYPES, GOOD_DEBT_TYPES } from "@/lib/constants"

interface Props {
  onComplete: () => void
}

type Step = "welcome" | "setup" | "budget_setup" | "first_debt"

const STRATEGY_OPTIONS = [
  {
    value: "snowball",
    label: "Snowball",
    tagline: "Pay smallest balance first",
    desc: "Quick wins keep you motivated. Wipe out small debts fast and roll that payment into the next one.",
  },
  {
    value: "avalanche",
    label: "Avalanche",
    tagline: "Pay highest rate first",
    desc: "Mathematically optimal. Destroys the most expensive debt first and saves you the most interest overall.",
  },
]

const SUGGESTED_CATEGORIES: { id: string; label: string; housingRelated?: true }[] = [
  { id: "groceries",      label: "Groceries" },
  { id: "dining",         label: "Dining Out" },
  { id: "utilities",      label: "Utilities" },
  { id: "transportation", label: "Transportation" },
  { id: "entertainment",  label: "Entertainment" },
  { id: "healthcare",     label: "Healthcare" },
  { id: "subscriptions",  label: "Subscriptions" },
  { id: "personal_care",  label: "Personal Care" },
  { id: "clothing",       label: "Clothing" },
  { id: "rent",           label: "Rent / Housing", housingRelated: true },
]

// ── Step 1: Welcome ────────────────────────────────────────────────────────

function WelcomeStep({ onNext }: { onNext: () => void }) {
  return (
    <div className="flex flex-col items-center text-center max-w-md mx-auto">
      <div className="w-16 h-16 rounded-2xl bg-red-600/20 border border-red-600/30 flex items-center justify-center mb-6">
        <TrendingDown size={28} className="text-red-400" />
      </div>

      <h1 className="text-white text-3xl font-bold mb-3 tracking-tight">Welcome to Accountable</h1>
      <p className="text-slate-400 text-lg mb-2">Your debt doesn't define you.</p>
      <p className="text-slate-500 text-sm leading-relaxed mb-10">
        Track every dollar you owe, build an attack plan, and watch your debt-free date get closer every month.
        Free. Open source. Your data stays on your machine — always.
      </p>

      <button
        onClick={onNext}
        className="flex items-center gap-2 px-8 py-4 bg-red-600 hover:bg-red-700 text-white font-bold text-lg rounded-xl transition-colors"
      >
        Let's do this <ArrowRight size={20} />
      </button>

      <p className="text-slate-600 text-xs mt-6">Takes about 2 minutes to set up</p>
    </div>
  )
}

// ── Step 2: Income + Strategy ──────────────────────────────────────────────

function SetupStep({ onNext }: { onNext: (income: number | null, partnerIncome: number | null, strategy: string) => void }) {
  const [income,        setIncome]        = useState("")
  const [partnerIncome, setPartnerIncome] = useState("")
  const [hasPartner,    setHasPartner]    = useState(false)
  const [strategy,      setStrategy]      = useState("snowball")

  function handleNext() {
    onNext(
      income ? parseFloat(income) : null,
      hasPartner && partnerIncome ? parseFloat(partnerIncome) : null,
      strategy,
    )
  }

  return (
    <div className="max-w-lg mx-auto w-full space-y-8">
      <div>
        <h2 className="text-white text-2xl font-bold mb-1">Your financial picture</h2>
        <p className="text-slate-400 text-sm">This stays on your machine. We use it to calculate how much you can throw at debt.</p>
      </div>

      {/* Income */}
      <section className="space-y-4">
        <h3 className="text-slate-300 font-semibold text-sm uppercase tracking-wider">Monthly take-home</h3>
        <div>
          <label className="block text-xs text-slate-400 mb-1">Your pay after taxes</label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
            <input
              type="number" min="0" step="1" placeholder="4,500" autoFocus
              value={income} onChange={e => setIncome(e.target.value)}
              className={inputCls + " pl-7"}
            />
          </div>
        </div>

        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox" checked={hasPartner} onChange={e => setHasPartner(e.target.checked)}
            className="w-4 h-4 rounded border-slate-600 bg-slate-800 text-red-500 focus:ring-red-500"
          />
          <span className="text-sm text-slate-300">My partner also contributes</span>
        </label>

        {hasPartner && (
          <div>
            <label className="block text-xs text-slate-400 mb-1">Partner's pay after taxes</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
              <input
                type="number" min="0" step="1" placeholder="3,200"
                value={partnerIncome} onChange={e => setPartnerIncome(e.target.value)}
                className={inputCls + " pl-7"}
              />
            </div>
          </div>
        )}
      </section>

      {/* Strategy */}
      <section className="space-y-3">
        <h3 className="text-slate-300 font-semibold text-sm uppercase tracking-wider">Attack strategy</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {STRATEGY_OPTIONS.map(opt => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setStrategy(opt.value)}
              className={`p-4 rounded-xl border text-left transition-all ${
                strategy === opt.value
                  ? "bg-red-600/20 border-red-600"
                  : "bg-slate-900 border-slate-800 hover:border-slate-700"
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <p className="text-white font-semibold text-sm">{opt.label}</p>
                {strategy === opt.value && <Check size={14} className="text-red-400" />}
              </div>
              <p className="text-slate-400 text-xs font-medium mb-1">{opt.tagline}</p>
              <p className="text-slate-500 text-xs leading-relaxed">{opt.desc}</p>
            </button>
          ))}
        </div>
      </section>

      <button
        onClick={handleNext}
        className="w-full flex items-center justify-center gap-2 py-3.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition-colors"
      >
        Continue <ChevronRight size={18} />
      </button>
    </div>
  )
}

// ── Step 3: First debt ─────────────────────────────────────────────────────

function FirstDebtStep({
  onFinish,
  onSkip,
}: {
  onFinish: () => void
  onSkip: () => void
}) {
  const [saved,          setSaved]          = useState<string[]>([])
  const [name,           setName]           = useState("")
  const [debtType,       setDebtType]       = useState("credit_card")
  const [balance,        setBalance]        = useState("")
  const [interestRate,   setInterestRate]   = useState("")
  const [minPayment,     setMinPayment]     = useState("")
  const [propertyValue,  setPropertyValue]  = useState("")
  const [saving,         setSaving]         = useState(false)
  const [error,          setError]          = useState("")

  const isMortgage = GOOD_DEBT_TYPES.includes(debtType as typeof GOOD_DEBT_TYPES[number])

  async function handleAdd() {
    if (!name || !balance || !interestRate || !minPayment) {
      setError("Fill in all fields to continue"); return
    }
    setSaving(true)
    setError("")
    try {
      await createDebt({
        name,
        debt_type:      debtType,
        balance:        parseFloat(balance),
        original_balance: parseFloat(balance),
        interest_rate:  parseFloat(interestRate) / 100,
        minimum_payment: parseFloat(minPayment),
        property_value: propertyValue ? parseFloat(propertyValue) : null,
      })
      setSaved(prev => [...prev, name])
      setName(""); setDebtType("credit_card"); setBalance(""); setInterestRate(""); setMinPayment(""); setPropertyValue("")
    } catch (err) {
      setError(typeof err === "string" ? err : "Failed to save debt")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-lg mx-auto w-full space-y-6">
      <div>
        <h2 className="text-white text-2xl font-bold mb-1">Add your debts</h2>
        <p className="text-slate-400 text-sm">Add as many as you like — you can always add more from the Debts page later.</p>
      </div>

      {/* Saved list */}
      {saved.length > 0 && (
        <div className="space-y-1.5">
          {saved.map((n, i) => (
            <div key={i} className="flex items-center gap-2 text-sm text-emerald-400">
              <Check size={14} className="flex-shrink-0" />
              <span>{n} added</span>
            </div>
          ))}
        </div>
      )}

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Debt name</label>
            <input type="text" placeholder="e.g. Chase Visa" value={name}
              onChange={e => setName(e.target.value)} className={inputCls} autoFocus />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Type</label>
            <select value={debtType} onChange={e => setDebtType(e.target.value)}
              className={inputCls + " cursor-pointer"}>
              {DEBT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
        </div>

        {isMortgage && (
          <>
            <div className="flex gap-2.5 bg-blue-950/40 border border-blue-800/40 rounded-lg px-3.5 py-2.5">
              <Info size={14} className="text-blue-400 flex-shrink-0 mt-0.5" />
              <p className="text-blue-300 text-xs leading-relaxed">
                Mortgages are tracked as good debt and won't count against your consumer debt-free date. Add your property value to include home equity in your net worth.
              </p>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Property value <span className="text-slate-600">(optional)</span></label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
                <input type="number" min="0" step="1000" placeholder="e.g. 420,000"
                  value={propertyValue} onChange={e => setPropertyValue(e.target.value)}
                  className={inputCls + " pl-7"} />
              </div>
            </div>
          </>
        )}

        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Balance</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
              <input type="number" min="0" step="0.01" placeholder="5,000" value={balance}
                onChange={e => setBalance(e.target.value)} className={inputCls + " pl-7"} />
            </div>
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">APR</label>
            <div className="relative">
              <input type="number" min="0" max="100" step="0.01" placeholder="22.99" value={interestRate}
                onChange={e => setInterestRate(e.target.value)} className={inputCls + " pr-7"} />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">%</span>
            </div>
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">
              {isMortgage ? "Mo. payment" : "Min. payment"}
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
              <input type="number" min="0" step="0.01" placeholder="150" value={minPayment}
                onChange={e => setMinPayment(e.target.value)} className={inputCls + " pl-7"} />
            </div>
          </div>
        </div>
        {error && <p className="text-red-400 text-xs">{error}</p>}
      </div>

      <div className="flex gap-3">
        <button
          onClick={saved.length > 0 ? onFinish : onSkip}
          className="flex-1 py-3 border border-slate-700 hover:border-slate-600 text-slate-400 hover:text-white font-medium rounded-xl transition-colors text-sm"
        >
          {saved.length > 0 ? "Done, go to dashboard →" : "Skip for now"}
        </button>
        <button
          onClick={handleAdd}
          disabled={saving}
          className="flex-1 flex items-center justify-center gap-2 py-3 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-bold rounded-xl transition-colors"
        >
          <Plus size={16} /> {saving ? "Saving…" : "Add debt"}
        </button>
      </div>
    </div>
  )
}

// ── Step 3: Budget categories ──────────────────────────────────────────────

function BudgetSetupStep({
  onFinish,
  onSkip,
}: {
  onFinish: () => void
  onSkip: () => void
}) {
  const [hasMortgage, setHasMortgage] = useState(false)
  const [selected,    setSelected]    = useState<Set<string>>(new Set(SUGGESTED_CATEGORIES.map(c => c.id)))
  const [limits,      setLimits]      = useState<Record<string, string>>({})
  const [saving,      setSaving]      = useState(false)

  const available = SUGGESTED_CATEGORIES.filter(c => !(hasMortgage && c.housingRelated))

  useEffect(() => {
    const housingIds = SUGGESTED_CATEGORIES.filter(c => c.housingRelated).map(c => c.id)
    setSelected(prev => {
      const next = new Set(prev)
      housingIds.forEach(id => hasMortgage ? next.delete(id) : next.add(id))
      return next
    })
  }, [hasMortgage])

  function toggle(id: string) {
    setSelected(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  async function handleCreate() {
    setSaving(true)
    const toCreate = available.filter(c => selected.has(c.id))
    for (const cat of toCreate) {
      const created = await createCategory(cat.label)
      const amount = parseFloat(limits[cat.id] || "0")
      if (amount > 0) {
        await createBudgetLimit({ category_id: created.id, amount })
      }
    }
    onFinish()
  }

  const selectedCount = available.filter(c => selected.has(c.id)).length

  return (
    <div className="max-w-lg mx-auto w-full space-y-6">
      <div>
        <h2 className="text-white text-2xl font-bold mb-1">Set up your budget</h2>
        <p className="text-slate-400 text-sm">
          Choose categories and set monthly limits. You can change everything later.
        </p>
        <label className="flex items-center gap-3 mt-4 cursor-pointer">
          <input
            type="checkbox" checked={hasMortgage} onChange={e => setHasMortgage(e.target.checked)}
            className="w-4 h-4 rounded border-slate-600 bg-slate-800 text-red-500 focus:ring-red-500"
          />
          <span className="text-sm text-slate-300">I have a mortgage / home loan</span>
        </label>
        {hasMortgage && (
          <div className="flex gap-2 mt-2 bg-blue-950/40 border border-blue-800/40 rounded-lg px-3 py-2">
            <Info size={13} className="text-blue-400 flex-shrink-0 mt-0.5" />
            <p className="text-blue-300 text-xs">Rent / Housing removed — your mortgage payment covers housing costs.</p>
          </div>
        )}
      </div>

      {/* Header row */}
      <div className="flex items-center justify-between px-1">
        <span className="text-xs text-slate-500 uppercase tracking-wide">Category</span>
        <span className="text-xs text-slate-500 uppercase tracking-wide mr-1">Monthly limit</span>
      </div>

      <div className="space-y-2">
        {available.map(cat => {
          const on = selected.has(cat.id)
          return (
            <div
              key={cat.id}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl border transition-all ${
                on ? "bg-red-600/10 border-red-600/40" : "bg-slate-900 border-slate-800"
              }`}
            >
              {/* Toggle + label */}
              <button
                type="button"
                onClick={() => toggle(cat.id)}
                className="flex items-center gap-2.5 flex-1 min-w-0 text-left"
              >
                <span className={`w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-all ${
                  on ? "bg-red-600 border-red-600" : "border-slate-600"
                }`}>
                  {on && <Check size={10} className="text-white" />}
                </span>
                <span className={`text-sm font-medium transition-colors ${on ? "text-white" : "text-slate-400"}`}>
                  {cat.label}
                </span>
              </button>

              {/* Amount input */}
              <div className="relative flex-shrink-0 w-28">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs">$</span>
                <input
                  type="number"
                  min="0"
                  step="50"
                  placeholder={on ? "e.g. 500" : "—"}
                  disabled={!on}
                  value={limits[cat.id] ?? ""}
                  onChange={e => setLimits(prev => ({ ...prev, [cat.id]: e.target.value }))}
                  onClick={e => e.stopPropagation()}
                  className={`w-full pl-5 pr-2 py-1.5 rounded-lg text-sm border focus:outline-none focus:ring-1 focus:ring-red-500 transition-colors ${
                    on
                      ? "bg-slate-800 border-slate-700 text-white placeholder-slate-500"
                      : "bg-transparent border-transparent text-slate-600 cursor-default"
                  }`}
                />
              </div>
            </div>
          )
        })}
      </div>

      <div className="flex gap-3">
        <button
          onClick={onSkip}
          className="flex-1 py-3 border border-slate-700 hover:border-slate-600 text-slate-400 hover:text-white font-medium rounded-xl transition-colors text-sm"
        >
          Skip for now
        </button>
        <button
          onClick={handleCreate}
          disabled={saving || selectedCount === 0}
          className="flex-1 flex items-center justify-center gap-2 py-3 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-bold rounded-xl transition-colors"
        >
          {saving ? "Creating…" : `Create ${selectedCount} categor${selectedCount === 1 ? "y" : "ies"} & continue`}
        </button>
      </div>
    </div>
  )
}

// ── Progress indicator ─────────────────────────────────────────────────────

function ProgressDots({ step }: { step: Step }) {
  const steps: Step[] = ["welcome", "setup", "budget_setup", "first_debt"]
  const idx = steps.indexOf(step)
  return (
    <div className="flex items-center gap-2 mb-12">
      {steps.map((s, i) => (
        <div
          key={s}
          className={`h-1.5 rounded-full transition-all duration-300 ${
            i === idx ? "w-6 bg-red-500" : i < idx ? "w-4 bg-red-800" : "w-4 bg-slate-700"
          }`}
        />
      ))}
    </div>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────

export function OnboardingPage({ onComplete }: Props) {
  const [step,          setStep]          = useState<Step>("welcome")
  const [income,        setIncome]        = useState<number | null>(null)
  const [partnerIncome, setPartnerIncome] = useState<number | null>(null)
  const [strategy,      setStrategy]      = useState("snowball")

  async function handleSetupNext(inc: number | null, partInc: number | null, strat: string) {
    setIncome(inc)
    setPartnerIncome(partInc)
    setStrategy(strat)
    await updateSettings({
      monthly_income:         inc,
      partner_monthly_income: partInc,
      payoff_strategy:        strat,
    })
    setStep("budget_setup")
  }

  async function finish() {
    await updateSettings({
      monthly_income:         income,
      partner_monthly_income: partnerIncome,
      payoff_strategy:        strategy,
      onboarded:              true,
    })
    onComplete()
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center px-4 py-12">
      <ProgressDots step={step} />

      {step === "welcome" && (
        <WelcomeStep onNext={() => setStep("setup")} />
      )}

      {step === "setup" && (
        <SetupStep onNext={handleSetupNext} />
      )}

      {step === "budget_setup" && (
        <BudgetSetupStep onFinish={() => setStep("first_debt")} onSkip={() => setStep("first_debt")} />
      )}

      {step === "first_debt" && (
        <FirstDebtStep onFinish={finish} onSkip={finish} />
      )}
    </div>
  )
}
