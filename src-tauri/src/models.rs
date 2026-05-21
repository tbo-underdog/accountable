use serde::{Deserialize, Serialize};

const GOOD_DEBT_TYPES: &[&str] = &["mortgage"];

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UserSettings {
    pub monthly_income: Option<f64>,
    pub partner_monthly_income: Option<f64>,
    pub payoff_strategy: String,
    pub currency: String,
    pub onboarded: bool,
}

impl Default for UserSettings {
    fn default() -> Self {
        Self {
            monthly_income: None,
            partner_monthly_income: None,
            payoff_strategy: "snowball".into(),
            currency: "USD".into(),
            onboarded: false,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Debt {
    pub id: u64,
    pub name: String,
    pub debt_type: String,
    pub balance: f64,
    pub original_balance: f64,
    pub interest_rate: f64,
    pub minimum_payment: f64,
    pub currency: String,
    pub lender: Option<String>,
    pub property_value: Option<f64>,
    pub paid_off_at: Option<String>,
    pub created_at: String,
}

impl Debt {
    pub fn is_good_debt(&self) -> bool {
        GOOD_DEBT_TYPES.contains(&self.debt_type.as_str())
    }

    pub fn is_active(&self) -> bool {
        self.paid_off_at.is_none()
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Account {
    pub id: u64,
    pub name: String,
    pub account_type: String,
    pub balance: f64,
    pub currency: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Transaction {
    pub id: u64,
    pub account_id: Option<u64>,
    pub category_id: Option<u64>,
    pub amount: f64,
    pub currency: String,
    pub description: String,
    pub transacted_on: String,
    pub pending: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Category {
    pub id: u64,
    pub name: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BudgetLimit {
    pub id: u64,
    pub category_id: u64,
    pub amount: f64,
    pub currency: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct AppData {
    pub settings: UserSettings,
    pub debts: Vec<Debt>,
    pub accounts: Vec<Account>,
    pub transactions: Vec<Transaction>,
    pub categories: Vec<Category>,
    pub budget_limits: Vec<BudgetLimit>,
    pub next_id: u64,
}

impl AppData {
    pub fn next_id(&mut self) -> u64 {
        let id = self.next_id;
        self.next_id += 1;
        id
    }
}

// ── Dashboard response types ───────────────────────────────────────────────

#[derive(Debug, Serialize)]
pub struct DashboardData {
    pub is_premium: bool,
    pub net_worth: NetWorthData,
    pub debts: DebtsSummary,
    pub debts_list: Vec<DebtSlider>,
    pub discretionary: f64,
    pub budget: BudgetData,
    pub recent_transactions: Vec<RecentTxn>,
    pub insights: InsightsData,
}

#[derive(Debug, Serialize)]
pub struct NetWorthData {
    pub assets: f64,
    pub debts: f64,
    pub total: f64,
}

#[derive(Debug, Serialize)]
pub struct DebtsSummary {
    pub total_balance: f64,
    pub active_count: usize,
    pub monthly_minimum: f64,
    pub debt_free_date: Option<String>,
    pub mortgage_balance: f64,
    pub mortgage_count: usize,
}

#[derive(Debug, Serialize, Clone)]
pub struct DebtSlider {
    pub id: u64,
    pub name: String,
    pub balance: f64,
    pub interest_rate: f64,
    pub minimum_payment: f64,
    pub currency: String,
}

#[derive(Debug, Serialize)]
pub struct BudgetData {
    pub period: String,
    pub categories: Vec<BudgetCategoryData>,
}

#[derive(Debug, Serialize)]
pub struct BudgetCategoryData {
    pub category_id: u64,
    pub name: String,
    pub limit: f64,
    pub spent: f64,
    pub over_budget: bool,
}

#[derive(Debug, Serialize)]
pub struct RecentTxn {
    pub id: u64,
    pub description: String,
    pub amount: f64,
    pub transacted_on: String,
}

#[derive(Debug, Serialize)]
pub struct InsightsData {
    pub unseen_count: u32,
}

// ── Budget limit with category name (for list endpoint) ───────────────────

#[derive(Debug, Serialize, Clone)]
pub struct BudgetBucket {
    pub id: u64,
    pub category_id: u64,
    pub category_name: String,
    pub amount: f64,
    pub currency: String,
}
