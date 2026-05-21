import { invoke } from '@tauri-apps/api/core'

// Tauri v2 requires camelCase keys in invoke() args.
// Return types from Rust keep snake_case (serde default).

// ── Settings ──────────────────────────────────────────────────────────────

export interface UserSettings {
  monthly_income: number | null
  partner_monthly_income: number | null
  payoff_strategy: string
  currency: string
  onboarded: boolean
}

export const getSettings = () =>
  invoke<UserSettings>('get_settings')

export const updateSettings = (params: {
  monthly_income: number | null
  partner_monthly_income: number | null
  payoff_strategy: string
  currency?: string
  onboarded?: boolean
}) =>
  invoke<UserSettings>('update_settings', {
    monthlyIncome:        params.monthly_income,
    partnerMonthlyIncome: params.partner_monthly_income,
    payoffStrategy:       params.payoff_strategy,
    currency:             params.currency,
    onboarded:            params.onboarded,
  })

// ── Debts ─────────────────────────────────────────────────────────────────

export interface Debt {
  id: number
  name: string
  debt_type: string
  balance: number
  original_balance: number
  interest_rate: number
  minimum_payment: number
  currency: string
  lender: string | null
  property_value: number | null
  paid_off_at: string | null
  created_at: string
}

export const listDebts = () => invoke<Debt[]>('list_debts')

export const createDebt = (params: {
  name: string
  debt_type: string
  balance: number
  original_balance: number
  interest_rate: number
  minimum_payment: number
  lender?: string | null
  property_value?: number | null
}) =>
  invoke<Debt>('create_debt', {
    name:            params.name,
    debtType:        params.debt_type,
    balance:         params.balance,
    originalBalance: params.original_balance,
    interestRate:    params.interest_rate,
    minimumPayment:  params.minimum_payment,
    lender:          params.lender ?? null,
    propertyValue:   params.property_value ?? null,
  })

export const updateDebt = (params: {
  id: number
  name?: string
  debt_type?: string
  balance?: number
  interest_rate?: number
  minimum_payment?: number
  lender?: string | null
  property_value?: number | null
  clear_property_value?: boolean
  paid_off_at?: string | null
}) =>
  invoke<Debt>('update_debt', {
    id:                  params.id,
    name:                params.name,
    debtType:            params.debt_type,
    balance:             params.balance,
    interestRate:        params.interest_rate,
    minimumPayment:      params.minimum_payment,
    lender:              params.lender,
    propertyValue:       params.property_value,
    clearPropertyValue:  params.clear_property_value,
    paidOffAt:           params.paid_off_at,
  })

export const markDebtPaidOff = (id: number) =>
  invoke<void>('mark_debt_paid_off', { id })

export const deleteDebt = (id: number) =>
  invoke<void>('delete_debt', { id })

// ── Accounts ──────────────────────────────────────────────────────────────

export interface Account {
  id: number
  name: string
  account_type: string
  balance: number
  currency: string
}

export const listAccounts = () => invoke<Account[]>('list_accounts')

export const createAccount = (params: {
  name: string
  account_type: string
  balance: number
  currency?: string
}) =>
  invoke<Account>('create_account', {
    name:        params.name,
    accountType: params.account_type,
    balance:     params.balance,
    currency:    params.currency,
  })

export const updateAccount = (params: {
  id: number
  name?: string
  account_type?: string
  balance?: number
}) =>
  invoke<Account>('update_account', {
    id:          params.id,
    name:        params.name,
    accountType: params.account_type,
    balance:     params.balance,
  })

export const deleteAccount = (id: number) =>
  invoke<void>('delete_account', { id })

// ── Categories ────────────────────────────────────────────────────────────

export interface Category {
  id: number
  name: string
}

export const listCategories = () => invoke<Category[]>('list_categories')

export const createCategory = (name: string) =>
  invoke<Category>('create_category', { name })

export const deleteCategory = (id: number) =>
  invoke<void>('delete_category', { id })

// ── Budget limits ─────────────────────────────────────────────────────────

export interface BudgetBucket {
  id: number
  category_id: number
  category_name: string
  amount: number
  currency: string
}

export const listBudgetLimits = () => invoke<BudgetBucket[]>('list_budget_limits')

export const createBudgetLimit = (params: { category_id: number; amount: number }) =>
  invoke<BudgetBucket>('create_budget_limit', {
    categoryId: params.category_id,
    amount:     params.amount,
  })

export const updateBudgetLimit = (id: number, amount: number) =>
  invoke<void>('update_budget_limit', { id, amount })

export const deleteBudgetLimit = (id: number) =>
  invoke<void>('delete_budget_limit', { id })

// ── Transactions ──────────────────────────────────────────────────────────

export interface Transaction {
  id: number
  account_id: number | null
  category_id: number | null
  amount: number
  currency: string
  description: string
  transacted_on: string
  pending: boolean
}

export const listTransactions = (params?: { month?: string; category_id?: number }) =>
  invoke<Transaction[]>('list_transactions', {
    month:      params?.month,
    categoryId: params?.category_id,
  })

export const createTransaction = (params: {
  description: string
  amount: number
  transacted_on?: string
  category_id?: number | null
  account_id?: number | null
  pending?: boolean
  currency?: string
}) =>
  invoke<Transaction>('create_transaction', {
    description:   params.description,
    amount:        params.amount,
    transactedOn:  params.transacted_on,
    categoryId:    params.category_id,
    accountId:     params.account_id,
    pending:       params.pending,
    currency:      params.currency,
  })

export const updateTransaction = (params: {
  id: number
  description?: string
  amount?: number
  transacted_on?: string
  category_id?: number | null
  account_id?: number | null
  pending?: boolean
}) =>
  invoke<Transaction>('update_transaction', {
    id:           params.id,
    description:  params.description,
    amount:       params.amount,
    transactedOn: params.transacted_on,
    categoryId:   params.category_id,
    accountId:    params.account_id,
    pending:      params.pending,
  })

export const deleteTransaction = (id: number) =>
  invoke<void>('delete_transaction', { id })

// ── Dashboard ─────────────────────────────────────────────────────────────

export interface DashboardData {
  is_premium: boolean
  net_worth: { assets: number; debts: number; total: number }
  debts: {
    total_balance: number
    active_count: number
    monthly_minimum: number
    debt_free_date: string | null
    mortgage_balance: number
    mortgage_count: number
  }
  debts_list: Array<{
    id: number
    name: string
    balance: number
    interest_rate: number
    minimum_payment: number
    currency: string
  }>
  discretionary: number
  budget: {
    period: string
    categories: Array<{
      category_id: number
      name: string
      limit: number
      spent: number
      over_budget: boolean
    }>
  }
  recent_transactions: Array<{
    id: number
    description: string
    amount: number
    transacted_on: string
  }>
  insights: { unseen_count: number }
}

export const getDashboard = () => invoke<DashboardData>('get_dashboard')
