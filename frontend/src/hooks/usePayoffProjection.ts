export interface Debt {
  id: string
  name: string
  balance: number
  interest_rate: number
  minimum_payment: number
  currency: string
}

export type Strategy = 'snowball' | 'avalanche'

export interface PayoffEntry {
  debt: Debt
  payoff_order: number
  months_to_payoff: number
  interest_paid: number
}

export interface PayoffProjection {
  schedule: PayoffEntry[]
  total_months: number
  total_interest_saved: number
  debt_free_date: Date
}

const MAX_MONTHS = 600

export function computePayoffProjection(
  debts: Debt[],
  strategy: Strategy,
  extraPayment: number,
): PayoffProjection {
  const active = debts.filter(d => d.balance > 0)
  const ordered = sortDebts(active, strategy)

  const queue = ordered.map(d => ({
    debt: d,
    remaining: d.balance,
    interestAccrued: 0,
    monthsToPayoff: 0,
    done: false,
  }))

  simulate(queue, extraPayment)

  const schedule: PayoffEntry[] = queue.map((entry, i) => ({
    debt: entry.debt,
    payoff_order: i + 1,
    months_to_payoff: entry.monthsToPayoff,
    interest_paid: entry.interestAccrued,
  }))

  const baseInterest = computeTotalInterest(ordered)
  const paidInterest = schedule.reduce((sum, e) => sum + e.interest_paid, 0)

  const total_months = Math.max(...schedule.map(e => e.months_to_payoff))
  const debt_free_date = new Date()
  debt_free_date.setMonth(debt_free_date.getMonth() + total_months)

  return {
    schedule,
    total_months,
    total_interest_saved: Math.max(0, baseInterest - paidInterest),
    debt_free_date,
  }
}

function simulate(
  queue: { debt: Debt; remaining: number; interestAccrued: number; monthsToPayoff: number; done: boolean }[],
  extraPayment: number,
) {
  let month = 0
  let rolledOver = 0

  while (queue.some(e => !e.done) && month < MAX_MONTHS) {
    month++
    const target = queue.find(e => !e.done)!

    for (const entry of queue) {
      if (entry.done) continue

      const monthlyInterest = entry.remaining * (entry.debt.interest_rate / 12)
      entry.remaining += monthlyInterest
      entry.interestAccrued += monthlyInterest

      let payment = entry.debt.minimum_payment
      if (entry === target) payment += extraPayment + rolledOver

      entry.remaining -= payment

      if (entry.remaining <= 0) {
        entry.monthsToPayoff = month
        entry.done = true
        rolledOver += entry.debt.minimum_payment
      }
    }
  }
}

function computeTotalInterest(debts: Debt[]): number {
  return debts.reduce((sum, d) => {
    const queue = [{ debt: d, remaining: d.balance, interestAccrued: 0, monthsToPayoff: 0, done: false }]
    simulate(queue, 0)
    return sum + queue[0].interestAccrued
  }, 0)
}

function sortDebts(debts: Debt[], strategy: Strategy): Debt[] {
  return [...debts].sort((a, b) =>
    strategy === 'snowball'
      ? a.balance - b.balance
      : b.interest_rate - a.interest_rate,
  )
}

export function usePayoffProjection(
  debts: Debt[],
  strategy: Strategy,
  extraPayment: number,
): PayoffProjection {
  return computePayoffProjection(debts, strategy, extraPayment)
}
