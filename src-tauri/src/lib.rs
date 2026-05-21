mod commands;
mod models;
mod storage;

use storage::{load, resolve_path, AppState};
use std::sync::Mutex;
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let path = resolve_path(app.handle());
            let data = load(&path);
            app.manage(AppState { data: Mutex::new(data), path });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_settings,
            commands::update_settings,
            commands::list_debts,
            commands::create_debt,
            commands::update_debt,
            commands::mark_debt_paid_off,
            commands::delete_debt,
            commands::list_accounts,
            commands::create_account,
            commands::update_account,
            commands::delete_account,
            commands::list_categories,
            commands::create_category,
            commands::delete_category,
            commands::list_budget_limits,
            commands::create_budget_limit,
            commands::update_budget_limit,
            commands::delete_budget_limit,
            commands::list_transactions,
            commands::create_transaction,
            commands::update_transaction,
            commands::delete_transaction,
            commands::get_dashboard,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
