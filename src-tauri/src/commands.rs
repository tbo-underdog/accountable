use chrono::{Datelike, Local, NaiveDate};
use std::collections::HashMap;
use tauri::State;

use crate::models::*;
use crate::storage::{save, AppState};

fn now_iso() -> String {
    Local::now().format("%Y-%m-%dT%H:%M:%S").to_string()
}

fn today_str() -> String {
    Local::now().format("%Y-%m-%d").to_string()
}

fn current_month_str() -> String {
    Local::now().format("%Y-%m").to_string()
}

// ── Settings ──────────────────────────────────────────────────────────────

#[tauri::command]
pub fn get_settings(state: State<AppState>) -> UserSettings {
    state.data.lock().unwrap().settings.clone()
}

#[tauri::command]
pub fn update_settings(
    state: State<AppState>,
    monthly_income: Option<f64>,
    partner_monthly_income: Option<f64>,
    payoff_strategy: String,
    currency: Option<String>,
    onboarded: Option<bool>,
) -> Result<UserSettings, String> {
    let mut data = state.data.lock().unwrap();
    data.settings.monthly_income = monthly_income;
    data.settings.partner_monthly_income = partner_monthly_income;
    data.settings.payoff_strategy = payoff_strategy;
    if let Some(c) = currency { data.settings.currency = c; }
    if let Some(o) = onboarded { data.settings.onboarded = o; }
    save(&state.path, &data)?;
    Ok(data.settings.clone())
}

// ── Debts ─────────────────────────────────────────────────────────────────

#[tauri::command]
pub fn list_debts(state: State<AppState>) -> Vec<Debt> {
    state
        .data
        .lock()
        .unwrap()
        .debts
        .iter()
        .filter(|d| d.is_active())
        .cloned()
        .collect()
}

#[tauri::command]
pub fn create_debt(
    state: State<AppState>,
    name: String,
    debt_type: String,
    balance: f64,
    original_balance: f64,
    interest_rate: f64,
    minimum_payment: f64,
    lender: Option<String>,
    property_value: Option<f64>,
) -> Result<Debt, String> {
    let mut data = state.data.lock().unwrap();
    let currency = data.settings.currency.clone();
    let debt = Debt {
        id: data.next_id(),
        name,
        debt_type,
        balance,
        original_balance,
        interest_rate,
        minimum_payment,
        currency,
        lender,
        property_value,
        paid_off_at: None,
        created_at: now_iso(),
    };
    data.debts.push(debt.clone());
    save(&state.path, &data)?;
    Ok(debt)
}

#[tauri::command]
pub fn update_debt(
    state: State<AppState>,
    id: u64,
    name: Option<String>,
    debt_type: Option<String>,
    balance: Option<f64>,
    interest_rate: Option<f64>,
    minimum_payment: Option<f64>,
    lender: Option<String>,
    property_value: Option<f64>,
    clear_property_value: Option<bool>,
    paid_off_at: Option<String>,
) -> Result<Debt, String> {
    let mut data = state.data.lock().unwrap();
    let debt = data
        .debts
        .iter_mut()
        .find(|d| d.id == id)
        .ok_or_else(|| format!("Debt {id} not found"))?;

    if let Some(v) = name { debt.name = v; }
    if let Some(v) = debt_type { debt.debt_type = v; }
    if let Some(v) = balance { debt.balance = v; }
    if let Some(v) = interest_rate { debt.interest_rate = v; }
    if let Some(v) = minimum_payment { debt.minimum_payment = v; }
    if let Some(v) = lender { debt.lender = if v.is_empty() { None } else { Some(v) }; }
    if clear_property_value == Some(true) { debt.property_value = None; }
    else if let Some(v) = property_value { debt.property_value = Some(v); }
    if let Some(v) = paid_off_at { debt.paid_off_at = if v.is_empty() { None } else { Some(v) }; }

    let updated = debt.clone();
    save(&state.path, &data)?;
    Ok(updated)
}

#[tauri::command]
pub fn mark_debt_paid_off(state: State<AppState>, id: u64) -> Result<(), String> {
    let mut data = state.data.lock().unwrap();
    let debt = data
        .debts
        .iter_mut()
        .find(|d| d.id == id)
        .ok_or_else(|| format!("Debt {id} not found"))?;
    debt.paid_off_at = Some(today_str());
    save(&state.path, &data)
}

#[tauri::command]
pub fn delete_debt(state: State<AppState>, id: u64) -> Result<(), String> {
    let mut data = state.data.lock().unwrap();
    data.debts.retain(|d| d.id != id);
    save(&state.path, &data)
}

// ── Accounts ──────────────────────────────────────────────────────────────

#[tauri::command]
pub fn list_accounts(state: State<AppState>) -> Vec<Account> {
    state.data.lock().unwrap().accounts.clone()
}

#[tauri::command]
pub fn create_account(
    state: State<AppState>,
    name: String,
    account_type: String,
    balance: f64,
    currency: Option<String>,
) -> Result<Account, String> {
    let mut data = state.data.lock().unwrap();
    let account = Account {
        id: data.next_id(),
        name,
        account_type,
        balance,
        currency: currency.unwrap_or_else(|| data.settings.currency.clone()),
    };
    data.accounts.push(account.clone());
    save(&state.path, &data)?;
    Ok(account)
}

#[tauri::command]
pub fn update_account(
    state: State<AppState>,
    id: u64,
    name: Option<String>,
    account_type: Option<String>,
    balance: Option<f64>,
) -> Result<Account, String> {
    let mut data = state.data.lock().unwrap();
    let acct = data
        .accounts
        .iter_mut()
        .find(|a| a.id == id)
        .ok_or_else(|| format!("Account {id} not found"))?;

    if let Some(v) = name { acct.name = v; }
    if let Some(v) = account_type { acct.account_type = v; }
    if let Some(v) = balance { acct.balance = v; }

    let updated = acct.clone();
    save(&state.path, &data)?;
    Ok(updated)
}

#[tauri::command]
pub fn delete_account(state: State<AppState>, id: u64) -> Result<(), String> {
    let mut data = state.data.lock().unwrap();
    data.accounts.retain(|a| a.id != id);
    save(&state.path, &data)
}

// ── Categories ────────────────────────────────────────────────────────────

#[tauri::command]
pub fn list_categories(state: State<AppState>) -> Vec<Category> {
    state.data.lock().unwrap().categories.clone()
}

#[tauri::command]
pub fn create_category(state: State<AppState>, name: String) -> Result<Category, String> {
    let mut data = state.data.lock().unwrap();
    let cat = Category { id: data.next_id(), name };
    data.categories.push(cat.clone());
    save(&state.path, &data)?;
    Ok(cat)
}

#[tauri::command]
pub fn delete_category(state: State<AppState>, id: u64) -> Result<(), String> {
    let mut data = state.data.lock().unwrap();
    data.categories.retain(|c| c.id != id);
    data.budget_limits.retain(|bl| bl.category_id != id);
    save(&state.path, &data)
}

// ── Budget limits ─────────────────────────────────────────────────────────

#[tauri::command]
pub fn list_budget_limits(state: State<AppState>) -> Vec<BudgetBucket> {
    let data = state.data.lock().unwrap();
    data.budget_limits
        .iter()
        .map(|bl| {
            let cat_name = data
                .categories
                .iter()
                .find(|c| c.id == bl.category_id)
                .map(|c| c.name.clone())
                .unwrap_or_default();
            BudgetBucket {
                id: bl.id,
                category_id: bl.category_id,
                category_name: cat_name,
                amount: bl.amount,
                currency: bl.currency.clone(),
            }
        })
        .collect()
}

#[tauri::command]
pub fn create_budget_limit(
    state: State<AppState>,
    category_id: u64,
    amount: f64,
) -> Result<BudgetBucket, String> {
    let mut data = state.data.lock().unwrap();
    let currency = data.settings.currency.clone();
    let cat_name = data
        .categories
        .iter()
        .find(|c| c.id == category_id)
        .map(|c| c.name.clone())
        .ok_or_else(|| format!("Category {category_id} not found"))?;

    let bl = BudgetLimit { id: data.next_id(), category_id, amount, currency };
    data.budget_limits.push(bl.clone());
    save(&state.path, &data)?;

    Ok(BudgetBucket {
        id: bl.id,
        category_id: bl.category_id,
        category_name: cat_name,
        amount: bl.amount,
        currency: bl.currency,
    })
}

#[tauri::command]
pub fn update_budget_limit(
    state: State<AppState>,
    id: u64,
    amount: f64,
) -> Result<BudgetLimit, String> {
    let mut data = state.data.lock().unwrap();
    let bl = data
        .budget_limits
        .iter_mut()
        .find(|b| b.id == id)
        .ok_or_else(|| format!("Budget limit {id} not found"))?;
    bl.amount = amount;
    let updated = bl.clone();
    save(&state.path, &data)?;
    Ok(updated)
}

#[tauri::command]
pub fn delete_budget_limit(state: State<AppState>, id: u64) -> Result<(), String> {
    let mut data = state.data.lock().unwrap();
    data.budget_limits.retain(|b| b.id != id);
    save(&state.path, &data)
}

// ── Transactions ──────────────────────────────────────────────────────────

#[tauri::command]
pub fn list_transactions(
    state: State<AppState>,
    month: Option<String>,
    category_id: Option<u64>,
) -> Vec<Transaction> {
    let data = state.data.lock().unwrap();
    let mut txns: Vec<Transaction> = data
        .transactions
        .iter()
        .filter(|t| {
            let month_ok = month
                .as_ref()
                .map(|m| t.transacted_on.starts_with(m.as_str()))
                .unwrap_or(true);
            let cat_ok = category_id
                .map(|c| t.category_id == Some(c))
                .unwrap_or(true);
            month_ok && cat_ok
        })
        .cloned()
        .collect();

    txns.sort_by(|a, b| b.transacted_on.cmp(&a.transacted_on));
    txns.truncate(200);
    txns
}

#[tauri::command]
pub fn create_transaction(
    state: State<AppState>,
    description: String,
    amount: f64,
    transacted_on: Option<String>,
    category_id: Option<u64>,
    account_id: Option<u64>,
    pending: Option<bool>,
    currency: Option<String>,
) -> Result<Transaction, String> {
    let mut data = state.data.lock().unwrap();
    let txn = Transaction {
        id: data.next_id(),
        account_id,
        category_id,
        amount,
        currency: currency.unwrap_or_else(|| data.settings.currency.clone()),
        description,
        transacted_on: transacted_on.unwrap_or_else(today_str),
        pending: pending.unwrap_or(false),
    };
    data.transactions.push(txn.clone());
    save(&state.path, &data)?;
    Ok(txn)
}

#[tauri::command]
pub fn update_transaction(
    state: State<AppState>,
    id: u64,
    description: Option<String>,
    amount: Option<f64>,
    transacted_on: Option<String>,
    category_id: Option<u64>,
    account_id: Option<u64>,
    pending: Option<bool>,
) -> Result<Transaction, String> {
    let mut data = state.data.lock().unwrap();
    let txn = data
        .transactions
        .iter_mut()
        .find(|t| t.id == id)
        .ok_or_else(|| format!("Transaction {id} not found"))?;

    if let Some(v) = description { txn.description = v; }
    if let Some(v) = amount { txn.amount = v; }
    if let Some(v) = transacted_on { txn.transacted_on = v; }
    if let Some(v) = category_id { txn.category_id = Some(v); }
    if let Some(v) = account_id { txn.account_id = Some(v); }
    if let Some(v) = pending { txn.pending = v; }

    let updated = txn.clone();
    save(&state.path, &data)?;
    Ok(updated)
}

#[tauri::command]
pub fn delete_transaction(state: State<AppState>, id: u64) -> Result<(), String> {
    let mut data = state.data.lock().unwrap();
    data.transactions.retain(|t| t.id != id);
    save(&state.path, &data)
}

// ── Dashboard ─────────────────────────────────────────────────────────────

#[tauri::command]
pub fn get_dashboard(state: State<AppState>) -> DashboardData {
    let data = state.data.lock().unwrap();

    let active_debts: Vec<&Debt> = data.debts.iter().filter(|d| d.is_active()).collect();
    let consumer_debts: Vec<&Debt> = active_debts.iter().filter(|d| !d.is_good_debt()).copied().collect();
    let good_debts: Vec<&Debt> = active_debts.iter().filter(|d| d.is_good_debt()).copied().collect();

    let account_assets: f64 = data.accounts.iter().map(|a| a.balance).sum();
    let home_equity: f64 = good_debts.iter()
        .filter_map(|d| d.property_value.map(|pv| (pv - d.balance).max(0.0)))
        .sum();
    let assets = account_assets + home_equity;

    // Mortgages with a known property value are already represented as equity in assets —
    // exclude them from total_debt to avoid double-counting.
    let total_debt: f64 = active_debts.iter()
        .filter(|d| !(d.is_good_debt() && d.property_value.is_some()))
        .map(|d| d.balance)
        .sum();
    let consumer_balance: f64 = consumer_debts.iter().map(|d| d.balance).sum();
    let monthly_minimum: f64 = consumer_debts.iter().map(|d| d.minimum_payment).sum();
    let all_debt_payments: f64 = active_debts.iter().map(|d| d.minimum_payment).sum();

    let current_month = current_month_str();
    let period_txns: Vec<&Transaction> = data
        .transactions
        .iter()
        .filter(|t| t.transacted_on.starts_with(&current_month))
        .collect();

    let spend_by_cat: HashMap<u64, f64> = period_txns
        .iter()
        .filter(|t| t.amount < 0.0)
        .filter_map(|t| t.category_id.map(|c| (c, t.amount.abs())))
        .fold(HashMap::new(), |mut m, (c, a)| { *m.entry(c).or_insert(0.0) += a; m });

    let budget_cats: Vec<BudgetCategoryData> = data
        .budget_limits
        .iter()
        .map(|bl| {
            let name = data
                .categories
                .iter()
                .find(|c| c.id == bl.category_id)
                .map(|c| c.name.clone())
                .unwrap_or_default();
            let spent = spend_by_cat.get(&bl.category_id).copied().unwrap_or(0.0);
            BudgetCategoryData {
                category_id: bl.category_id,
                name,
                limit: bl.amount,
                spent: round2(spent),
                over_budget: spent > bl.amount,
            }
        })
        .collect();

    let mut sorted_txns = data.transactions.clone();
    sorted_txns.sort_by(|a, b| b.transacted_on.cmp(&a.transacted_on));
    let recent_transactions = sorted_txns
        .iter()
        .take(5)
        .map(|t| RecentTxn {
            id: t.id,
            description: t.description.clone(),
            amount: t.amount,
            transacted_on: t.transacted_on.clone(),
        })
        .collect();

    let income = data.settings.monthly_income.unwrap_or(0.0)
        + data.settings.partner_monthly_income.unwrap_or(0.0);
    let expenses: f64 = data.budget_limits.iter().map(|bl| bl.amount).sum();
    let discretionary = (income - expenses - all_debt_payments).max(0.0);

    let debt_free_date = debt_free_date(&consumer_debts, &data.settings.payoff_strategy);

    let debts_list: Vec<DebtSlider> = consumer_debts
        .iter()
        .map(|d| DebtSlider {
            id: d.id,
            name: d.name.clone(),
            balance: d.balance,
            interest_rate: d.interest_rate,
            minimum_payment: d.minimum_payment,
            currency: d.currency.clone(),
        })
        .collect();

    DashboardData {
        is_premium: true,
        net_worth: NetWorthData {
            assets: round2(assets),
            debts: round2(total_debt),
            total: round2(assets - total_debt),
        },
        debts: DebtsSummary {
            total_balance: round2(consumer_balance),
            active_count: consumer_debts.len(),
            monthly_minimum: round2(monthly_minimum),
            debt_free_date,
            mortgage_balance: round2(good_debts.iter().map(|d| d.balance).sum()),
            mortgage_count: good_debts.len(),
        },
        debts_list,
        discretionary: round2(discretionary),
        budget: BudgetData { period: current_month, categories: budget_cats },
        recent_transactions,
        insights: InsightsData { unseen_count: 0 },
    }
}

// ── Helpers ───────────────────────────────────────────────────────────────

fn round2(v: f64) -> f64 {
    (v * 100.0).round() / 100.0
}

fn debt_free_date(debts: &[&Debt], strategy: &str) -> Option<String> {
    let active: Vec<_> = debts.iter().filter(|d| d.balance > 0.0).collect();
    if active.is_empty() {
        return None;
    }

    struct Entry {
        remaining: f64,
        rate: f64,
        min_payment: f64,
        months: Option<u32>,
    }

    let mut queue: Vec<Entry> = active
        .iter()
        .map(|d| Entry {
            remaining: d.balance,
            rate: d.interest_rate,
            min_payment: d.minimum_payment,
            months: None,
        })
        .collect();

    match strategy {
        "avalanche" => queue.sort_by(|a, b| b.rate.partial_cmp(&a.rate).unwrap()),
        _ => queue.sort_by(|a, b| a.remaining.partial_cmp(&b.remaining).unwrap()),
    }

    let mut month: u32 = 0;
    let mut rolled: f64 = 0.0;

    while queue.iter().any(|e| e.months.is_none()) && month < 600 {
        month += 1;
        let target = queue.iter().position(|e| e.months.is_none()).unwrap();

        for (i, entry) in queue.iter_mut().enumerate() {
            if entry.months.is_some() { continue; }
            entry.remaining += entry.remaining * (entry.rate / 12.0);
            let payment = if i == target { entry.min_payment + rolled } else { entry.min_payment };
            entry.remaining -= payment;
            if entry.remaining <= 0.0 {
                entry.months = Some(month);
                rolled += entry.min_payment;
            }
        }
    }

    let max_months = queue.iter().filter_map(|e| e.months).max()? as i64;
    let future = Local::now().date_naive().checked_add_months(chrono::Months::new(max_months as u32))?;
    Some(NaiveDate::from_ymd_opt(future.year(), future.month(), 1)?.format("%Y-%m-%d").to_string())
}
