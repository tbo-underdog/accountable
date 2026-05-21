import { useState } from 'react'
import { usePayoffProjection, type Debt, type Strategy } from '@/hooks/usePayoffProjection'
import { TrendingDown } from 'lucide-react'

interface Props {
  debts: Debt[]
  maxExtra?: number
}

function formatMonths(months: number): string {
  const y = Math.floor(months / 12)
  const m = months % 12
  if (y === 0) return `${m}mo`
  if (m === 0) return `${y}yr`
  return `${y}yr ${m}mo`
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(amount)
}

function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
}

export function DebtPayoffSlider({ debts, maxExtra = 1000 }: Props) {
  const [extra, setExtra] = useState(0)
  const [strategy, setStrategy] = useState<Strategy>('snowball')

  const projection = usePayoffProjection(debts, strategy, extra)
  const baseline = usePayoffProjection(debts, strategy, 0)

  const monthsSaved = baseline.total_months - projection.total_months

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-6 bg-white dark:bg-slate-900">
      <SliderContent
        extra={extra}
        setExtra={setExtra}
        maxExtra={maxExtra}
        strategy={strategy}
        setStrategy={setStrategy}
        projection={projection}
        monthsSaved={monthsSaved}
      />
    </div>
  )
}

interface SliderContentProps {
  extra: number
  setExtra: (v: number) => void
  maxExtra: number
  strategy: Strategy
  setStrategy: (s: Strategy) => void
  projection: ReturnType<typeof usePayoffProjection>
  monthsSaved: number
}

function SliderContent({ extra, setExtra, maxExtra, strategy, setStrategy, projection, monthsSaved }: SliderContentProps) {
  const sliderMax  = Math.max(maxExtra, 100)
  const sliderStep = Math.max(10, Math.round(sliderMax / 100 / 10) * 10)

  return (
    <div className="space-y-6">
      {/* Strategy toggle */}
      <div className="flex gap-2">
        {(['snowball', 'avalanche'] as Strategy[]).map(s => (
          <button
            key={s}
            onClick={() => setStrategy(s)}
            className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors capitalize ${
              strategy === s
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Summary bar */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4">
          <p className="text-slate-500 dark:text-slate-400 text-xs mb-1">Debt-free</p>
          <p className="text-slate-900 dark:text-white font-bold text-lg">{formatDate(projection.debt_free_date)}</p>
          {monthsSaved > 0 && (
            <p className="text-emerald-600 dark:text-emerald-400 text-xs mt-0.5">↓ {monthsSaved}mo sooner</p>
          )}
        </div>
        <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4">
          <p className="text-slate-500 dark:text-slate-400 text-xs mb-1">Interest saved</p>
          <p className="text-slate-900 dark:text-white font-bold text-lg">{formatCurrency(projection.total_interest_saved)}</p>
          {projection.total_interest_saved > 0 && (
            <p className="text-emerald-600 dark:text-emerald-400 text-xs mt-0.5">vs minimums only</p>
          )}
        </div>
      </div>

      {/* Slider */}
      <div>
        <div className="flex justify-between text-sm mb-2">
          <span className="text-slate-500 dark:text-slate-400">Extra monthly payment</span>
          <span className="text-slate-900 dark:text-white font-semibold">
            {extra > 0 ? `+${formatCurrency(extra)}/mo` : 'None'}
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={sliderMax}
          step={sliderStep}
          value={extra}
          onChange={e => setExtra(Number(e.target.value))}
          className="w-full accent-red-500"
        />
        <div className="flex justify-between text-xs text-slate-400 dark:text-slate-600 mt-1">
          <span>$0</span>
          <span className="text-emerald-600 dark:text-emerald-500 font-medium">{formatCurrency(sliderMax)} available</span>
        </div>
      </div>

      {/* Payoff sequence */}
      <div className="space-y-2">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">Attack order</p>
        {projection.schedule.map(entry => (
          <div
            key={entry.debt.id}
            className="flex items-center justify-between py-2.5 px-3 rounded-lg bg-slate-50 dark:bg-slate-800/50"
          >
            <div className="flex items-center gap-3">
              <span className="w-5 h-5 rounded-full bg-red-100 dark:bg-red-950 text-red-600 dark:text-red-400 text-xs font-bold flex items-center justify-center shrink-0">
                {entry.payoff_order}
              </span>
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-white">{entry.debt.name}</p>
                <p className="text-xs text-slate-400">{formatCurrency(entry.debt.balance)}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">{formatMonths(entry.months_to_payoff)}</p>
              <p className="text-xs text-slate-400">{formatCurrency(entry.interest_paid)} interest</p>
            </div>
          </div>
        ))}
      </div>

      {projection.schedule.length === 0 && (
        <div className="text-center py-8">
          <TrendingDown className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
          <p className="text-slate-900 dark:text-white font-semibold">No active debts</p>
          <p className="text-slate-500 dark:text-slate-400 text-sm">Add a debt to see your payoff plan.</p>
        </div>
      )}
    </div>
  )
}
