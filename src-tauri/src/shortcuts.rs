use crate::db::Database;
use serde::{Deserialize, Serialize};
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Manager, PhysicalPosition, PhysicalSize, WebviewWindow};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
pub enum DockEdge {
    Top,
    Bottom,
    Left,
    Right,
}

impl DockEdge {
    pub fn from_str(s: &str) -> Self {
        match s.to_lowercase().as_str() {
            "bottom" => DockEdge::Bottom,
            "left" => DockEdge::Left,
            "right" => DockEdge::Right,
            _ => DockEdge::Top,
        }
    }

    pub fn as_str(&self) -> &'static str {
        match self {
            DockEdge::Top => "Top",
            DockEdge::Bottom => "Bottom",
            DockEdge::Left => "Left",
            DockEdge::Right => "Right",
        }
    }
}

pub fn position_window(window: &WebviewWindow, edge: DockEdge) -> Result<(), String> {
    let monitor = window
        .current_monitor()
        .map_err(|e| e.to_string())?
        .or_else(|| window.primary_monitor().ok().flatten())
        .ok_or_else(|| "No monitor found".to_string())?;

    let screen_size = monitor.size();
    let screen_pos = monitor.position();
    let margin = 12i32;

    let (w, h, x, y) = match edge {
        DockEdge::Top => {
            let w = (screen_size.width as f64 * 0.65).round() as u32;
            let h = 340u32;
            let x = screen_pos.x + ((screen_size.width as i32 - w as i32) / 2);
            let y = screen_pos.y + margin;
            (w, h, x, y)
        }
        DockEdge::Bottom => {
            let w = (screen_size.width as f64 * 0.65).round() as u32;
            let h = 340u32;
            let x = screen_pos.x + ((screen_size.width as i32 - w as i32) / 2);
            let y = screen_pos.y + screen_size.height as i32 - h as i32 - margin;
            (w, h, x, y)
        }
        DockEdge::Left => {
            let w = 380u32;
            let h = (screen_size.height as f64 * 0.72).round() as u32;
            let x = screen_pos.x + margin;
            let y = screen_pos.y + ((screen_size.height as i32 - h as i32) / 2);
            (w, h, x, y)
        }
        DockEdge::Right => {
            let w = 380u32;
            let h = (screen_size.height as f64 * 0.72).round() as u32;
            let x = screen_pos.x + screen_size.width as i32 - w as i32 - margin;
            let y = screen_pos.y + ((screen_size.height as i32 - h as i32) / 2);
            (w, h, x, y)
        }
    };

    window
        .set_size(PhysicalSize::new(w, h))
        .map_err(|e| e.to_string())?;
    window
        .set_position(PhysicalPosition::new(x, y))
        .map_err(|e| e.to_string())?;

    Ok(())
}

pub fn toggle_hanger_window(app: &AppHandle) -> Result<bool, String> {
    let window = app
        .get_webview_window("main")
        .ok_or_else(|| "Main window not found".to_string())?;

    let is_visible = window.is_visible().map_err(|e| e.to_string())?;
    if is_visible {
        window.hide().map_err(|e| e.to_string())?;
        Ok(false)
    } else {
        if let Some(db) = app.try_state::<Arc<Mutex<Database>>>() {
            if let Ok(guard) = db.lock() {
                if let Ok(settings) = guard.get_settings() {
                    let edge = settings
                        .get("dock_edge")
                        .map(|s| DockEdge::from_str(s))
                        .unwrap_or(DockEdge::Top);
                    let _ = position_window(&window, edge);
                }
            }
        }
        window.show().map_err(|e| e.to_string())?;
        window.set_focus().map_err(|e| e.to_string())?;
        Ok(true)
    }
}

pub fn register_global_shortcut(app: &AppHandle, shortcut: &str) -> Result<(), String> {
    let gs = app.global_shortcut();
    let _ = gs.unregister_all();

    gs.on_shortcut(shortcut, move |app_handle, _shortcut, event| {
        if event.state == ShortcutState::Pressed {
            let _ = toggle_hanger_window(app_handle);
        }
    })
    .map_err(|e| format!("Failed to register shortcut '{shortcut}': {e}"))?;

    Ok(())
}
