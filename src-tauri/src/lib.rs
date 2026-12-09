pub mod clipboard;
pub mod commands;
pub mod db;
pub mod shortcuts;

use clipboard::{start_clipboard_monitor, ClipboardMonitorState};
use db::Database;
use shortcuts::{position_window, register_global_shortcut, DockEdge};
use std::fs;
use std::sync::{Arc, Mutex};
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .setup(|app| {
            let app_dir = app
                .path()
                .app_data_dir()
                .expect("Failed to resolve app data directory");
            fs::create_dir_all(&app_dir).expect("Failed to create app data directory");
            let db_path = app_dir.join("hanger_clipboard.db");

            let database = Database::new(db_path).expect("Failed to initialize SQLite database");
            let settings = database.get_settings().unwrap_or_default();

            let db_arc = Arc::new(Mutex::new(database));
            let monitor_arc = Arc::new(ClipboardMonitorState::new());

            app.manage(db_arc.clone());
            app.manage(monitor_arc.clone());

            start_clipboard_monitor(app.handle().clone(), db_arc, monitor_arc);

            let shortcut = settings
                .get("shortcut")
                .cloned()
                .unwrap_or_else(|| "CommandOrControl+Shift+V".to_string());
            if let Err(e) = register_global_shortcut(app.handle(), &shortcut) {
                eprintln!("[shortcuts] {e}");
            }

            if let Some(window) = app.get_webview_window("main") {
                let edge = settings
                    .get("dock_edge")
                    .map(|s| DockEdge::from_str(s))
                    .unwrap_or(DockEdge::Top);
                let _ = position_window(&window, edge);
            }

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_clipboard_items,
            commands::get_clipboard_item,
            commands::delete_clipboard_item,
            commands::clear_clipboard_history,
            commands::toggle_pin_item,
            commands::toggle_favorite_item,
            commands::reorder_clipboard_item,
            commands::insert_clipboard_item_between,
            commands::paste_clipboard_item,
            commands::assign_item_collection,
            commands::list_collections,
            commands::create_collection,
            commands::delete_collection,
            commands::get_settings,
            commands::update_setting,
            commands::set_dock_edge,
            commands::set_global_shortcut,
            commands::toggle_window,
            commands::hide_window,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Hanger Clipboard");
}
