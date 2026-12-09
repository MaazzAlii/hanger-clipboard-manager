use crate::clipboard::{write_item_to_clipboard, ClipboardMonitorState};
use crate::db::{ClipboardItem, Collection, Database, ItemQuery};
use crate::shortcuts::{position_window, register_global_shortcut, toggle_hanger_window, DockEdge};
use std::collections::HashMap;
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Manager, State};

#[tauri::command]
pub fn get_clipboard_items(
    db: State<'_, Arc<Mutex<Database>>>,
    query: Option<ItemQuery>,
) -> Result<Vec<ClipboardItem>, String> {
    let guard = db.lock().map_err(|e| e.to_string())?;
    guard
        .get_items(query.unwrap_or_default())
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn get_clipboard_item(
    db: State<'_, Arc<Mutex<Database>>>,
    id: String,
) -> Result<ClipboardItem, String> {
    let guard = db.lock().map_err(|e| e.to_string())?;
    guard.get_item(&id).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn delete_clipboard_item(
    db: State<'_, Arc<Mutex<Database>>>,
    id: String,
) -> Result<(), String> {
    let guard = db.lock().map_err(|e| e.to_string())?;
    guard.delete_item(&id).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn clear_clipboard_history(
    db: State<'_, Arc<Mutex<Database>>>,
    keep_pinned: Option<bool>,
    keep_favorites: Option<bool>,
) -> Result<usize, String> {
    let guard = db.lock().map_err(|e| e.to_string())?;
    guard
        .clear_history(keep_pinned.unwrap_or(true), keep_favorites.unwrap_or(true))
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn toggle_pin_item(
    db: State<'_, Arc<Mutex<Database>>>,
    id: String,
) -> Result<ClipboardItem, String> {
    let guard = db.lock().map_err(|e| e.to_string())?;
    guard.toggle_pin(&id).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn toggle_favorite_item(
    db: State<'_, Arc<Mutex<Database>>>,
    id: String,
) -> Result<ClipboardItem, String> {
    let guard = db.lock().map_err(|e| e.to_string())?;
    guard.toggle_favorite(&id).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn reorder_clipboard_item(
    db: State<'_, Arc<Mutex<Database>>>,
    id: String,
    new_position: f64,
) -> Result<ClipboardItem, String> {
    let guard = db.lock().map_err(|e| e.to_string())?;
    guard
        .reorder_item(&id, new_position)
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn insert_clipboard_item_between(
    db: State<'_, Arc<Mutex<Database>>>,
    id: String,
    prev_id: Option<String>,
    next_id: Option<String>,
) -> Result<ClipboardItem, String> {
    let guard = db.lock().map_err(|e| e.to_string())?;
    guard
        .insert_between(&id, prev_id.as_deref(), next_id.as_deref())
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn paste_clipboard_item(
    app: AppHandle,
    db: State<'_, Arc<Mutex<Database>>>,
    monitor: State<'_, Arc<ClipboardMonitorState>>,
    id: String,
    hide_after: Option<bool>,
) -> Result<(), String> {
    let item = {
        let guard = db.lock().map_err(|e| e.to_string())?;
        guard.get_item(&id).map_err(|e| e.to_string())?
    };

    write_item_to_clipboard(&item, &monitor)?;

    if hide_after.unwrap_or(true) {
        if let Some(window) = app.get_webview_window("main") {
            let _ = window.hide();
        }
    }
    Ok(())
}

#[tauri::command]
pub fn assign_item_collection(
    db: State<'_, Arc<Mutex<Database>>>,
    item_id: String,
    collection_id: Option<String>,
) -> Result<ClipboardItem, String> {
    let guard = db.lock().map_err(|e| e.to_string())?;
    guard
        .assign_to_collection(&item_id, collection_id.as_deref())
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn list_collections(db: State<'_, Arc<Mutex<Database>>>) -> Result<Vec<Collection>, String> {
    let guard = db.lock().map_err(|e| e.to_string())?;
    guard.list_collections().map_err(|e| e.to_string())
}

#[tauri::command]
pub fn create_collection(
    db: State<'_, Arc<Mutex<Database>>>,
    name: String,
    color: Option<String>,
    icon: Option<String>,
) -> Result<Collection, String> {
    let guard = db.lock().map_err(|e| e.to_string())?;
    guard
        .create_collection(&name, color.as_deref(), icon.as_deref())
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn delete_collection(
    db: State<'_, Arc<Mutex<Database>>>,
    id: String,
) -> Result<(), String> {
    let guard = db.lock().map_err(|e| e.to_string())?;
    guard.delete_collection(&id).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn get_settings(
    db: State<'_, Arc<Mutex<Database>>>,
) -> Result<HashMap<String, String>, String> {
    let guard = db.lock().map_err(|e| e.to_string())?;
    guard.get_settings().map_err(|e| e.to_string())
}

#[tauri::command]
pub fn update_setting(
    db: State<'_, Arc<Mutex<Database>>>,
    key: String,
    value: String,
) -> Result<(), String> {
    let guard = db.lock().map_err(|e| e.to_string())?;
    guard.update_setting(&key, &value).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn set_dock_edge(
    app: AppHandle,
    db: State<'_, Arc<Mutex<Database>>>,
    edge: DockEdge,
) -> Result<(), String> {
    {
        let guard = db.lock().map_err(|e| e.to_string())?;
        guard
            .update_setting("dock_edge", edge.as_str())
            .map_err(|e| e.to_string())?;
    }
    if let Some(window) = app.get_webview_window("main") {
        position_window(&window, edge)?;
    }
    Ok(())
}

#[tauri::command]
pub fn set_global_shortcut(
    app: AppHandle,
    db: State<'_, Arc<Mutex<Database>>>,
    shortcut: String,
) -> Result<(), String> {
    register_global_shortcut(&app, &shortcut)?;
    let guard = db.lock().map_err(|e| e.to_string())?;
    guard
        .update_setting("shortcut", &shortcut)
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn toggle_window(app: AppHandle) -> Result<bool, String> {
    toggle_hanger_window(&app)
}

#[tauri::command]
pub fn hide_window(app: AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("main") {
        window.hide().map_err(|e| e.to_string())?;
    }
    Ok(())
}
