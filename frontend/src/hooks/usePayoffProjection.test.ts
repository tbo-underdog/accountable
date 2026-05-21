import { describe, it, expect } from 'vitest'
import { computePayoffProjection } from './usePayoffProjection'

const debt = (overrides: Partial<Parameters<typeof computePayoffProjection>[0][0]> = {}) => ({
  id: '1',
  name: 'Test Debt',
  balance: 1000,
  interest_rate: 0.12,
  minimum_payment: 100,
  currency: 'USD',
  ...overrides,
})

describe('computePayoffProjection — snowball', () => {
  it('orders debts smallest balance first', () => {
    const debts = [
      debt({ id: '1', balance: 5000 }),
      debt({ id: '2', balance: 1000 }),
      debt({ id: '3', balance: 3000 }),
    ]

    const result = computePayoffProjection(debts, 'snowball', 0)

    expect(result.schedule.map(e => e.debt.id)).toEqual(['2', '3', '1'])
  })
})

describe('computePayoffProjection — avalanche', () => {
  it('orders debts highest interest rate first', () => {
    const debts = [
      debt({ id: '1', interest_rate: 0.15 }),
      debt({ id: '2', interest_rate: 0.24 }),
      debt({ id: '3', interest_rate: 0.18 }),
    ]

    const result = computePayoffProjection(debts, 'avalanche', 0)

    expect(result.schedule.map(e => e.debt.id)).toEqual(['2', '3', '1'])
  })
})

describe('computePayoffProjection — months_to_payoff', () => {
  it('calculates correct months for a simple debt', () => {
    // $1000, 12% APR, $200/month → 6 months (matches DebtPayoffCalculator)
    const debts = [debt({ balance: 1000, interest_rate: 0.12, minimum_payment: 200 })]

    const result = computePayoffProjection(debts, 'snowball', 0)

    expect(result.schedule[0].months_to_payoff).toBe(6)
  })
})

describe('computePayoffProjection — zero-balance debts', () => {
  it('excludes debts with zero balance', () => {
    const debts = [
      debt({ id: '1', balance: 0 }),
      debt({ id: '2', balance: 500 }),
    ]

    const result = computePayoffProjection(debts, 'snowball', 0)

    expect(result.schedule).toHaveLength(1)
    expect(result.schedule[0].debt.id).toBe('2')
  })
})

describe('computePayoffProjection — extra payment', () => {
  it('reduces total_months when extra payment is applied', () => {
    const debts = [debt({ balance: 1000, interest_rate: 0.12, minimum_payment: 200 })]

    const base = computePayoffProjection(debts, 'snowball', 0)
    const boosted = computePayoffProjection(debts, 'snowball', 100)

    expect(boosted.total_months).toBeLessThan(base.total_months)
  })

  it('reports positive total_interest_saved when extra payment is applied', () => {
    const debts = [debt({ balance: 1000, interest_rate: 0.12, minimum_payment: 200 })]

    const result = computePayoffProjection(debts, 'snowball', 100)

    expect(result.total_interest_saved).toBeGreaterThan(0)
  })
})

describe('computePayoffProjection — total_months', () => {
  it('equals the last debt payoff month across all debts', () => {
    const debts = [
      debt({ id: '1', balance: 500,  interest_rate: 0.12, minimum_payment: 100 }),
      debt({ id: '2', balance: 2000, interest_rate: 0.12, minimum_payment: 100 }),
    ]

    const result = computePayoffProjection(debts, 'snowball', 0)
    const maxMonth = Math.max(...result.schedule.map(e => e.months_to_payoff))

    expect(result.total_months).toBe(maxMonth)
  })
})
