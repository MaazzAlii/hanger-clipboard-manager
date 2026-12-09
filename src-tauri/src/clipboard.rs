use crate::db::{ClipboardItem, ContentType, Database, NewClipboardItem};
use arboard::{Clipboard, ImageData};
use base64::{engine::general_purpose::STANDARD as BASE64, Engine as _};
use image::{ImageBuffer, ImageEncoder, Rgba};
use std::borrow::Cow;
use std::sync::{
    atomic::{AtomicBool, Ordering},
    Arc, Mutex,
};
use std::thread;
use std::time::Duration;
use tauri::{AppHandle, Emitter};

pub struct ClipboardMonitorState {
    pub pause_next: AtomicBool,
    pub last_hash: Mutex<Option<String>>,
}

impl ClipboardMonitorState {
    pub fn new() -> Self {
        Self {
            pause_next: AtomicBool::new(false),
            last_hash: Mutex::new(None),
        }
    }
}

pub fn start_clipboard_monitor(
    app: AppHandle,
    db: Arc<Mutex<Database>>,
    state: Arc<ClipboardMonitorState>,
) {
    thread::spawn(move || {
        let mut clipboard = match Clipboard::new() {
            Ok(c) => c,
            Err(e) => {
                eprintln!("[clipboard] Failed to initialize clipboard: {e}");
                return;
            }
        };

        loop {
            thread::sleep(Duration::from_millis(500));

            let enabled = {
                let guard = db.lock().ok();
                guard
                    .and_then(|d| d.get_settings().ok())
                    .and_then(|s| s.get("monitor_enabled").cloned())
                    .map(|v| v != "false")
                    .unwrap_or(true)
            };
            if !enabled {
                continue;
            }

            if let Some(new_item) = read_clipboard_snapshot(&mut clipboard) {
                let hash = Database::compute_hash(&new_item);

                if state.pause_next.swap(false, Ordering::SeqCst) {
                    if let Ok(mut last) = state.last_hash.lock() {
                        *last = Some(hash);
                    }
                    continue;
                }

                let is_same_as_last = state
                    .last_hash
                    .lock()
                    .ok()
                    .and_then(|g| g.clone())
                    .map(|h| h == hash)
                    .unwrap_or(false);

                if is_same_as_last {
                    continue;
                }

                if let Ok(mut last) = state.last_hash.lock() {
                    *last = Some(hash);
                }

                let saved = {
                    let guard = match db.lock() {
                        Ok(g) => g,
                        Err(_) => continue,
                    };
                    guard.insert_or_bump_item(new_item)
                };

                if let Ok(item) = saved {
                    let _ = app.emit("clipboard-updated", &item);
                }
            }
        }
    });
}

fn read_clipboard_snapshot(clipboard: &mut Clipboard) -> Option<NewClipboardItem> {
    // 1. Check file list first (if supported on platform)
    if let Ok(files) = clipboard.get().file_list() {
        if !files.is_empty() {
            let paths: Vec<String> = files
                .into_iter()
                .map(|p| p.to_string_lossy().to_string())
                .collect();
            let content = paths.join("\n");
            let preview = if paths.len() == 1 {
                paths[0].clone()
            } else {
                format!("{} files: {}", paths.len(), paths[0])
            };
            let byte_size = content.len() as i64;
            return Some(NewClipboardItem {
                content_type: ContentType::Files,
                content,
                html_content: None,
                image_data: None,
                file_paths: Some(paths),
                preview,
                byte_size,
            });
        }
    }

    // 2. Check image
    if let Ok(img) = clipboard.get_image() {
        if let Some(png_b64) = encode_rgba_to_png_base64(&img) {
            let byte_size = img.bytes.len() as i64;
            let preview = format!("Image ({}x{})", img.width, img.height);
            return Some(NewClipboardItem {
                content_type: ContentType::Image,
                content: preview.clone(),
                html_content: None,
                image_data: Some(png_b64),
                file_paths: None,
                preview,
                byte_size,
            });
        }
    }

    // 3. Check HTML / Rich Text + plain text
    let html = clipboard.get().html().ok().filter(|h| !h.trim().is_empty());
    if let Ok(text) = clipboard.get_text() {
        if text.is_empty() && html.is_none() {
            return None;
        }
        let preview: String = text.chars().take(160).collect();
        let byte_size = text.len() as i64;
        let content_type = if html.is_some() {
            ContentType::RichText
        } else {
            ContentType::Text
        };
        return Some(NewClipboardItem {
            content_type,
            content: text,
            html_content: html,
            image_data: None,
            file_paths: None,
            preview,
            byte_size,
        });
    }

    None
}

fn encode_rgba_to_png_base64(img: &ImageData<'_>) -> Option<String> {
    let buffer: ImageBuffer<Rgba<u8>, &[u8]> =
        ImageBuffer::from_raw(img.width as u32, img.height as u32, img.bytes.as_ref())?;
    let mut png_bytes = Vec::new();
    let encoder = image::codecs::png::PngEncoder::new(&mut png_bytes);
    encoder
        .write_image(
            buffer.as_raw(),
            img.width as u32,
            img.height as u32,
            image::ExtendedColorType::Rgba8,
        )
        .ok()?;
    Some(BASE64.encode(png_bytes))
}

pub fn write_item_to_clipboard(
    item: &ClipboardItem,
    state: &ClipboardMonitorState,
) -> Result<(), String> {
    let mut clipboard = Clipboard::new().map_err(|e| e.to_string())?;
    state.pause_next.store(true, Ordering::SeqCst);

    match item.content_type {
        ContentType::Text => clipboard
            .set_text(item.content.clone())
            .map_err(|e| e.to_string()),
        ContentType::RichText => {
            if let Some(html) = &item.html_content {
                clipboard
                    .set_html(html.clone(), Some(item.content.clone()))
                    .map_err(|e| e.to_string())
            } else {
                clipboard
                    .set_text(item.content.clone())
                    .map_err(|e| e.to_string())
            }
        }
        ContentType::Image => {
            let b64 = item
                .image_data
                .as_ref()
                .ok_or_else(|| "Missing image data".to_string())?;
            let png_bytes = BASE64.decode(b64).map_err(|e| e.to_string())?;
            let decoded = image::load_from_memory(&png_bytes)
                .map_err(|e| e.to_string())?
                .to_rgba8();
            let (w, h) = decoded.dimensions();
            let img_data = ImageData {
                width: w as usize,
                height: h as usize,
                bytes: Cow::Owned(decoded.into_raw()),
            };
            clipboard.set_image(img_data).map_err(|e| e.to_string())
        }
        ContentType::Files => clipboard
            .set_text(item.content.clone())
            .map_err(|e| e.to_string()),
    }
}
