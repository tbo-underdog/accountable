import { useState, useEffect } from "react"
import { Settings, Check } from "lucide-react"
import { PageShell } from "@/components/PageShell"
import { getSettings, updateSettings } from "@/lib/commands"
import { inputCls, labelCls } from "@/lib/styles"

export function SettingsPage() {
  const [income,        setIncome]        = useState("")
  const [partnerIncome, setPartnerIncome] = useState("")
  const [hasPartner,    setHasPartner]    = useState(false)
  const [strategy,      setStrategy]      = useState("snowball")
  const [loading,       setLoading]       = useState(true)
  const [saving,        setSaving]        = useState(false)
  const [saved,         setSaved]         = useState(false)
  const [errors,        setErrors]        = useState<string[]>([])

  useEffect(() => {
    getSettings().then(s => {
      setIncome(s.monthly_income != null ? String(s.monthly_income) : "")
      setPartnerIncome(s.partner_monthly_income != null ? String(s.partner_monthly_income) : "")
      setHasPartner(s.partner_monthly_income != null && s.partner_monthly_income > 0)
      setStrategy(s.payoff_strategy)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setErrors([])
    setSaving(true)
    setSaved(false)
    try {
      await updateSettings({
        monthly_income:         income ? parseFloat(income) : null,
        partner_monthly_income: hasPartner && partnerIncome ? parseFloat(partnerIncome) : null,
        payoff_strategy:        strategy,
      })
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (err) {
      setErrors([typeof err === "string" ? err : "Something went wrong"])
    } finally { setSaving(false) }
  }

  if (loading) return <PageShell loading />

  return (
    <PageShell>
      <main className="max-w-lg mx-auto px-4 py-8 pb-24 sm:pb-8">

        <div className="flex items-center gap-2 mb-8">
          <Settings size={20} className="text-slate-400" />
          <h1 className="text-white font-bold text-xl">Settings</h1>
        </div>

        <form onSubmit={handleSave} className="space-y-8">

          {/* Income */}
          <section>
            <h2 className="text-white font-semibold mb-4 pb-2 border-b border-slate-800">Income</h2>
            <div className="space-y-4">
              <div>
                <label className={labelCls}>Your monthly take-home pay</label>
                <p className="text-slate-500 text-xs mb-2">After taxes, what lands in your account each month</p>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
                  <input type="number" min="0" step="1" placeholder="4,500"
                    value={income} onChange={e => setIncome(e.target.value)} className={inputCls + " pl-7"} />
                </div>
              </div>

              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={hasPartner} onChange={e => setHasPartner(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-600 bg-slate-800 text-red-500 focus:ring-red-500" />
                <span className="text-sm text-slate-300">My partner also contributes to household income</span>
              </label>

              {hasPartner && (
                <div>
                  <label className={labelCls}>Partner's monthly take-home pay</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
                    <input type="number" min="0" step="1" placeholder="3,200"
                      value={partnerIncome} onChange={e => setPartnerIncome(e.target.value)} className={inputCls + " pl-7"} />
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Payoff strategy */}
          <section>
            <h2 className="text-white font-semibold mb-4 pb-2 border-b border-slate-800">Payoff Strategy</h2>
            <div className="grid grid-cols-2 gap-3">
              {[
                { value: "snowball", label: "Snowball", desc: "Pay smallest balance first — builds momentum." },
                { value: "avalanche", label: "Avalanche", desc: "Pay highest rate first — minimizes interest paid." },
              ].map(opt => (
                <button key={opt.value} type="button" onClick={() => setStrategy(opt.value)}
                  className={`p-4 rounded-xl border text-left transition-colors ${
                    strategy === opt.value
                      ? "bg-red-600/20 border-red-600 text-white"
                      : "bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700"
                  }`}>
                  <p className="font-semibold text-sm mb-1">{opt.label}</p>
                  <p className="text-xs opacity-70">{opt.desc}</p>
                </button>
              ))}
            </div>
          </section>

          {errors.map((e, i) => <p key={i} className="text-red-400 text-sm">{e}</p>)}

          <button type="submit" disabled={saving}
            className="w-full py-3 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2">
            {saved ? <><Check size={16} /> Saved</> : saving ? "Saving…" : "Save changes"}
          </button>
        </form>
      </main>
    </PageShell>
  )
}
