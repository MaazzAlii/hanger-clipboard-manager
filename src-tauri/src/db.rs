use chrono::Utc;
use rusqlite::{params, Connection, OptionalExtension};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::collections::HashMap;
use std::path::Path;
use thiserror::Error;
use uuid::Uuid;

#[derive(Debug, Error)]
pub enum DbError {
    #[error("SQLite error: {0}")]
    Sqlite(#[from] rusqlite::Error),
    #[error("Serialization error: {0}")]
    Serde(#[from] serde_json::Error),
    #[error("Item not found: {0}")]
    NotFound(String),
    #[error("Invalid input: {0}")]
    InvalidInput(String),
}

pub type DbResult<T> = Result<T, DbError>;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum ContentType {
    Text,
    RichText,
    Image,
    Files,
}

impl ContentType {
    pub fn as_str(&self) -> &'static str {
        match self {
            ContentType::Text => "text",
            ContentType::RichText => "rich_text",
            ContentType::Image => "image",
            ContentType::Files => "files",
        }
    }

    pub fn from_str(s: &str) -> DbResult<Self> {
        match s {
            "text" => Ok(ContentType::Text),
            "rich_text" => Ok(ContentType::RichText),
            "image" => Ok(ContentType::Image),
            "files" => Ok(ContentType::Files),
            _ => Err(DbError::InvalidInput(format!("Unknown content_type: {s}"))),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ClipboardItem {
    pub id: String,
    pub content_type: ContentType,
    pub content: String,
    pub html_content: Option<String>,
    pub image_data: Option<String>,
    pub file_paths: Option<Vec<String>>,
    pub content_hash: String,
    pub preview: String,
    pub byte_size: i64,
    pub is_pinned: bool,
    pub is_favorite: bool,
    pub collection_id: Option<String>,
    pub position: f64,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NewClipboardItem {
    pub content_type: ContentType,
    pub content: String,
    pub html_content: Option<String>,
    pub image_data: Option<String>,
    pub file_paths: Option<Vec<String>>,
    pub preview: String,
    pub byte_size: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Collection {
    pub id: String,
    pub name: String,
    pub color: Option<String>,
    pub icon: Option<String>,
    pub position: f64,
    pub created_at: String,
}

#[derive(Debug, Clone, Default, Deserialize)]
pub struct ItemQuery {
    pub search: Option<String>,
    pub content_type: Option<ContentType>,
    pub collection_id: Option<String>,
    pub favorites_only: Option<bool>,
    pub pinned_only: Option<bool>,
    pub limit: Option<i64>,
    pub offset: Option<i64>,
}

pub struct Database {
    conn: Connection,
}

impl Database {
    pub fn new<P: AsRef<Path>>(path: P) -> DbResult<Self> {
        let conn = Connection::open(path)?;
        let db = Self { conn };
        db.init_schema()?;
        Ok(db)
    }

    pub fn in_memory() -> DbResult<Self> {
        let conn = Connection::open_in_memory()?;
        let db = Self { conn };
        db.init_schema()?;
        Ok(db)
    }

    fn init_schema(&self) -> DbResult<()> {
        self.conn.execute_batch(
            r#"
            PRAGMA journal_mode = WAL;
            PRAGMA foreign_keys = ON;

            CREATE TABLE IF NOT EXISTS collections (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL UNIQUE,
                color TEXT,
                icon TEXT,
                position REAL NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS clipboard_items (
                id TEXT PRIMARY KEY,
                content_type TEXT NOT NULL,
                content TEXT NOT NULL,
                html_content TEXT,
                image_data TEXT,
                file_paths TEXT,
                content_hash TEXT NOT NULL,
                preview TEXT NOT NULL,
                byte_size INTEGER NOT NULL,
                is_pinned INTEGER NOT NULL DEFAULT 0,
                is_favorite INTEGER NOT NULL DEFAULT 0,
                collection_id TEXT REFERENCES collections(id) ON DELETE SET NULL,
                position REAL NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_items_hash ON clipboard_items(content_hash);
            CREATE INDEX IF NOT EXISTS idx_items_position ON clipboard_items(is_pinned DESC, position DESC);
            CREATE INDEX IF NOT EXISTS idx_items_collection ON clipboard_items(collection_id);

            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );
            "#,
        )?;

        let defaults = [
            ("history_limit", "20"),
            ("dock_edge", "Top"),
            ("shortcut", "CommandOrControl+Shift+V"),
            ("auto_paste", "false"),
            ("monitor_enabled", "true"),
        ];
        for (k, v) in defaults {
            self.conn.execute(
                "INSERT OR IGNORE INTO settings (key, value) VALUES (?1, ?2)",
                params![k, v],
            )?;
        }

        Ok(())
    }

    pub fn compute_hash(item: &NewClipboardItem) -> String {
        let mut hasher = Sha256::new();
        hasher.update(item.content_type.as_str().as_bytes());
        hasher.update(b":");
        hasher.update(item.content.as_bytes());
        if let Some(html) = &item.html_content {
            hasher.update(b":html:");
            hasher.update(html.as_bytes());
        }
        if let Some(img) = &item.image_data {
            hasher.update(b":img:");
            hasher.update(img.as_bytes());
        }
        if let Some(files) = &item.file_paths {
            hasher.update(b":files:");
            for f in files {
                hasher.update(f.as_bytes());
                hasher.update(b"\0");
            }
        }
        hex::encode(hasher.finalize())
    }

    fn max_position(&self) -> DbResult<f64> {
        let max: Option<f64> = self
            .conn
            .query_row("SELECT MAX(position) FROM clipboard_items", [], |r| r.get(0))?;
        Ok(max.unwrap_or(0.0))
    }

    pub fn get_history_limit(&self) -> DbResult<i64> {
        let val: Option<String> = self
            .conn
            .query_row(
                "SELECT value FROM settings WHERE key = 'history_limit'",
                [],
                |r| r.get(0),
            )
            .optional()?;
        Ok(val.and_then(|s| s.parse::<i64>().ok()).unwrap_or(20).max(1))
    }

    /// Inserts a new clipboard item or bumps an existing duplicate (by SHA-256 hash) to the top.
    /// Enforces the configured `history_limit` by pruning oldest unpinned, non-favorite items.
    pub fn insert_or_bump_item(&self, item: NewClipboardItem) -> DbResult<ClipboardItem> {
        let hash = Self::compute_hash(&item);
        let now = Utc::now().to_rfc3339();
        let top_pos = self.max_position()? + 1.0;

        let existing_id: Option<String> = self
            .conn
            .query_row(
                "SELECT id FROM clipboard_items WHERE content_hash = ?1 LIMIT 1",
                params![hash],
                |r| r.get(0),
            )
            .optional()?;

        let id = if let Some(existing_id) = existing_id {
            self.conn.execute(
                "UPDATE clipboard_items SET position = ?1, updated_at = ?2 WHERE id = ?3",
                params![top_pos, now, existing_id],
            )?;
            existing_id
        } else {
            let new_id = Uuid::new_v4().to_string();
            let file_paths_json = item
                .file_paths
                .as_ref()
                .map(serde_json::to_string)
                .transpose()?;
            self.conn.execute(
                r#"
                INSERT INTO clipboard_items (
                    id, content_type, content, html_content, image_data, file_paths,
                    content_hash, preview, byte_size, is_pinned, is_favorite,
                    collection_id, position, created_at, updated_at
                ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, 0, 0, NULL, ?10, ?11, ?11)
                "#,
                params![
                    new_id,
                    item.content_type.as_str(),
                    item.content,
                    item.html_content,
                    item.image_data,
                    file_paths_json,
                    hash,
                    item.preview,
                    item.byte_size,
                    top_pos,
                    now
                ],
            )?;
            new_id
        };

        self.enforce_history_limit()?;
        self.get_item(&id)
    }

    pub fn enforce_history_limit(&self) -> DbResult<usize> {
        let limit = self.get_history_limit()?;
        let deleted = self.conn.execute(
            r#"
            DELETE FROM clipboard_items
            WHERE is_pinned = 0 AND is_favorite = 0
              AND id NOT IN (
                SELECT id FROM clipboard_items
                WHERE is_pinned = 0 AND is_favorite = 0
                ORDER BY position DESC
                LIMIT ?1
              )
            "#,
            params![limit],
        )?;
        Ok(deleted)
    }

    fn row_to_item(row: &rusqlite::Row<'_>) -> rusqlite::Result<ClipboardItem> {
        let ct_str: String = row.get(1)?;
        let content_type = ContentType::from_str(&ct_str).unwrap_or(ContentType::Text);
        let files_json: Option<String> = row.get(5)?;
        let file_paths = files_json.and_then(|s| serde_json::from_str::<Vec<String>>(&s).ok());
        Ok(ClipboardItem {
            id: row.get(0)?,
            content_type,
            content: row.get(2)?,
            html_content: row.get(3)?,
            image_data: row.get(4)?,
            file_paths,
            content_hash: row.get(6)?,
            preview: row.get(7)?,
            byte_size: row.get(8)?,
            is_pinned: row.get::<_, i64>(9)? != 0,
            is_favorite: row.get::<_, i64>(10)? != 0,
            collection_id: row.get(11)?,
            position: row.get(12)?,
            created_at: row.get(13)?,
            updated_at: row.get(14)?,
        })
    }

    pub fn get_item(&self, id: &str) -> DbResult<ClipboardItem> {
        self.conn
            .query_row(
                r#"
                SELECT id, content_type, content, html_content, image_data, file_paths,
                       content_hash, preview, byte_size, is_pinned, is_favorite,
                       collection_id, position, created_at, updated_at
                FROM clipboard_items WHERE id = ?1
                "#,
                params![id],
                Self::row_to_item,
            )
            .optional()?
            .ok_or_else(|| DbError::NotFound(id.to_string()))
    }

    pub fn get_items(&self, query: ItemQuery) -> DbResult<Vec<ClipboardItem>> {
        let mut sql = String::from(
            r#"
            SELECT id, content_type, content, html_content, image_data, file_paths,
                   content_hash, preview, byte_size, is_pinned, is_favorite,
                   collection_id, position, created_at, updated_at
            FROM clipboard_items
            WHERE 1=1
            "#,
        );
        let mut dyn_params: Vec<Box<dyn rusqlite::ToSql>> = Vec::new();

        if let Some(search) = query.search.as_ref().filter(|s| !s.trim().is_empty()) {
            sql.push_str(" AND (content LIKE ? OR preview LIKE ?)");
            let pat = format!("%{}%", search.trim());
            dyn_params.push(Box::new(pat.clone()));
            dyn_params.push(Box::new(pat));
        }
        if let Some(ct) = &query.content_type {
            sql.push_str(" AND content_type = ?");
            dyn_params.push(Box::new(ct.as_str().to_string()));
        }
        if let Some(cid) = &query.collection_id {
            sql.push_str(" AND collection_id = ?");
            dyn_params.push(Box::new(cid.clone()));
        }
        if query.favorites_only.unwrap_or(false) {
            sql.push_str(" AND is_favorite = 1");
        }
        if query.pinned_only.unwrap_or(false) {
            sql.push_str(" AND is_pinned = 1");
        }

        sql.push_str(" ORDER BY is_pinned DESC, position DESC");

        let limit = query.limit.unwrap_or(100).max(1);
        let offset = query.offset.unwrap_or(0).max(0);
        sql.push_str(" LIMIT ? OFFSET ?");
        dyn_params.push(Box::new(limit));
        dyn_params.push(Box::new(offset));

        let param_refs: Vec<&dyn rusqlite::ToSql> = dyn_params.iter().map(|b| b.as_ref()).collect();
        let mut stmt = self.conn.prepare(&sql)?;
        let rows = stmt.query_map(param_refs.as_slice(), Self::row_to_item)?;
        let mut items = Vec::new();
        for row in rows {
            items.push(row?);
        }
        Ok(items)
    }

    pub fn delete_item(&self, id: &str) -> DbResult<()> {
        let affected = self
            .conn
            .execute("DELETE FROM clipboard_items WHERE id = ?1", params![id])?;
        if affected == 0 {
            return Err(DbError::NotFound(id.to_string()));
        }
        Ok(())
    }

    pub fn clear_history(&self, keep_pinned: bool, keep_favorites: bool) -> DbResult<usize> {
        let mut sql = String::from("DELETE FROM clipboard_items WHERE 1=1");
        if keep_pinned {
            sql.push_str(" AND is_pinned = 0");
        }
        if keep_favorites {
            sql.push_str(" AND is_favorite = 0");
        }
        let affected = self.conn.execute(&sql, [])?;
        Ok(affected)
    }

    pub fn toggle_pin(&self, id: &str) -> DbResult<ClipboardItem> {
        let now = Utc::now().to_rfc3339();
        let affected = self.conn.execute(
            "UPDATE clipboard_items SET is_pinned = CASE WHEN is_pinned = 0 THEN 1 ELSE 0 END, updated_at = ?1 WHERE id = ?2",
            params![now, id],
        )?;
        if affected == 0 {
            return Err(DbError::NotFound(id.to_string()));
        }
        self.get_item(id)
    }

    pub fn toggle_favorite(&self, id: &str) -> DbResult<ClipboardItem> {
        let now = Utc::now().to_rfc3339();
        let affected = self.conn.execute(
            "UPDATE clipboard_items SET is_favorite = CASE WHEN is_favorite = 0 THEN 1 ELSE 0 END, updated_at = ?1 WHERE id = ?2",
            params![now, id],
        )?;
        if affected == 0 {
            return Err(DbError::NotFound(id.to_string()));
        }
        self.get_item(id)
    }

    pub fn reorder_item(&self, id: &str, new_position: f64) -> DbResult<ClipboardItem> {
        let now = Utc::now().to_rfc3339();
        let affected = self.conn.execute(
            "UPDATE clipboard_items SET position = ?1, updated_at = ?2 WHERE id = ?3",
            params![new_position, now, id],
        )?;
        if affected == 0 {
            return Err(DbError::NotFound(id.to_string()));
        }
        self.get_item(id)
    }

    /// Places `id` between `prev_id` (higher in list, larger position) and `next_id` (lower in list, smaller position).
    /// Rebalances positions automatically if the gap becomes too small.
    pub fn insert_between(
        &self,
        id: &str,
        prev_id: Option<&str>,
        next_id: Option<&str>,
    ) -> DbResult<ClipboardItem> {
        let prev_pos = match prev_id {
            Some(pid) => Some(self.get_item(pid)?.position),
            None => None,
        };
        let next_pos = match next_id {
            Some(nid) => Some(self.get_item(nid)?.position),
            None => None,
        };

        let new_pos = match (prev_pos, next_pos) {
            (Some(p), Some(n)) => {
                if (p - n).abs() < 1e-6 {
                    self.rebalance_positions()?;
                    let p2 = self.get_item(prev_id.unwrap())?.position;
                    let n2 = self.get_item(next_id.unwrap())?.position;
                    (p2 + n2) / 2.0
                } else {
                    (p + n) / 2.0
                }
            }
            (None, Some(n)) => n + 1.0,
            (Some(p), None) => p - 1.0,
            (None, None) => self.max_position()? + 1.0,
        };

        self.reorder_item(id, new_pos)
    }

    fn rebalance_positions(&self) -> DbResult<()> {
        let mut stmt = self
            .conn
            .prepare("SELECT id FROM clipboard_items ORDER BY position ASC")?;
        let ids: Vec<String> = stmt
            .query_map([], |r| r.get(0))?
            .collect::<Result<Vec<_>, _>>()?;
        for (idx, item_id) in ids.iter().enumerate() {
            self.conn.execute(
                "UPDATE clipboard_items SET position = ?1 WHERE id = ?2",
                params![(idx + 1) as f64, item_id],
            )?;
        }
        Ok(())
    }

    pub fn assign_to_collection(
        &self,
        item_id: &str,
        collection_id: Option<&str>,
    ) -> DbResult<ClipboardItem> {
        let now = Utc::now().to_rfc3339();
        let affected = self.conn.execute(
            "UPDATE clipboard_items SET collection_id = ?1, updated_at = ?2 WHERE id = ?3",
            params![collection_id, now, item_id],
        )?;
        if affected == 0 {
            return Err(DbError::NotFound(item_id.to_string()));
        }
        self.get_item(item_id)
    }

    pub fn create_collection(
        &self,
        name: &str,
        color: Option<&str>,
        icon: Option<&str>,
    ) -> DbResult<Collection> {
        let trimmed = name.trim();
        if trimmed.is_empty() {
            return Err(DbError::InvalidInput("Collection name cannot be empty".into()));
        }
        let id = Uuid::new_v4().to_string();
        let now = Utc::now().to_rfc3339();
        let max_pos: Option<f64> = self
            .conn
            .query_row("SELECT MAX(position) FROM collections", [], |r| r.get(0))?;
        let pos = max_pos.unwrap_or(0.0) + 1.0;

        self.conn.execute(
            "INSERT INTO collections (id, name, color, icon, position, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
            params![id, trimmed, color, icon, pos, now],
        )?;

        Ok(Collection {
            id,
            name: trimmed.to_string(),
            color: color.map(String::from),
            icon: icon.map(String::from),
            position: pos,
            created_at: now,
        })
    }

    pub fn list_collections(&self) -> DbResult<Vec<Collection>> {
        let mut stmt = self.conn.prepare(
            "SELECT id, name, color, icon, position, created_at FROM collections ORDER BY position ASC",
        )?;
        let rows = stmt.query_map([], |r| {
            Ok(Collection {
                id: r.get(0)?,
                name: r.get(1)?,
                color: r.get(2)?,
                icon: r.get(3)?,
                position: r.get(4)?,
                created_at: r.get(5)?,
            })
        })?;
        Ok(rows.collect::<Result<Vec<_>, _>>()?)
    }

    pub fn delete_collection(&self, id: &str) -> DbResult<()> {
        let affected = self
            .conn
            .execute("DELETE FROM collections WHERE id = ?1", params![id])?;
        if affected == 0 {
            return Err(DbError::NotFound(id.to_string()));
        }
        Ok(())
    }

    pub fn get_settings(&self) -> DbResult<HashMap<String, String>> {
        let mut stmt = self.conn.prepare("SELECT key, value FROM settings")?;
        let rows = stmt.query_map([], |r| Ok((r.get::<_, String>(0)?, r.get::<_, String>(1)?)))?;
        let mut map = HashMap::new();
        for row in rows {
            let (k, v) = row?;
            map.insert(k, v);
        }
        Ok(map)
    }

    pub fn update_setting(&self, key: &str, value: &str) -> DbResult<()> {
        self.conn.execute(
            "INSERT INTO settings (key, value) VALUES (?1, ?2) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
            params![key, value],
        )?;
        if key == "history_limit" {
            self.enforce_history_limit()?;
        }
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample_text(s: &str) -> NewClipboardItem {
        NewClipboardItem {
            content_type: ContentType::Text,
            content: s.to_string(),
            html_content: None,
            image_data: None,
            file_paths: None,
            preview: s.chars().take(80).collect(),
            byte_size: s.len() as i64,
        }
    }

    #[test]
    fn test_insert_and_deduplicate_sha256() {
        let db = Database::in_memory().unwrap();
        let first = db.insert_or_bump_item(sample_text("hello world")).unwrap();
        let second = db.insert_or_bump_item(sample_text("second item")).unwrap();
        let bumped = db.insert_or_bump_item(sample_text("hello world")).unwrap();

        assert_eq!(first.id, bumped.id);
        assert!(bumped.position > second.position);

        let items = db.get_items(ItemQuery::default()).unwrap();
        assert_eq!(items.len(), 2);
        assert_eq!(items[0].id, first.id);
    }

    #[test]
    fn test_history_limit_preserves_pinned_and_favorites() {
        let db = Database::in_memory().unwrap();
        db.update_setting("history_limit", "3").unwrap();

        let pinned = db.insert_or_bump_item(sample_text("pinned")).unwrap();
        db.toggle_pin(&pinned.id).unwrap();

        let fav = db.insert_or_bump_item(sample_text("favorite")).unwrap();
        db.toggle_favorite(&fav.id).unwrap();

        for i in 0..5 {
            db.insert_or_bump_item(sample_text(&format!("item-{i}"))).unwrap();
        }

        let items = db.get_items(ItemQuery::default()).unwrap();
        // 3 regular + 1 pinned + 1 favorite = 5 total
        assert_eq!(items.len(), 5);
        assert!(items.iter().any(|i| i.id == pinned.id));
        assert!(items.iter().any(|i| i.id == fav.id));
    }

    #[test]
    fn test_insert_between_and_reorder() {
        let db = Database::in_memory().unwrap();
        let a = db.insert_or_bump_item(sample_text("A")).unwrap();
        let b = db.insert_or_bump_item(sample_text("B")).unwrap();
        let c = db.insert_or_bump_item(sample_text("C")).unwrap();
        // Order is C (3.0), B (2.0), A (1.0). Move A between C and B.
        let moved = db.insert_between(&a.id, Some(&c.id), Some(&b.id)).unwrap();
        assert!(moved.position < c.position && moved.position > b.position);

        let items = db.get_items(ItemQuery::default()).unwrap();
        let ids: Vec<&str> = items.iter().map(|i| i.id.as_str()).collect();
        assert_eq!(ids, vec![c.id.as_str(), a.id.as_str(), b.id.as_str()]);
    }

    #[test]
    fn test_search_collections_and_clear() {
        let db = Database::in_memory().unwrap();
        let col = db.create_collection("Work", Some("#3b82f6"), Some("briefcase")).unwrap();
        let item1 = db.insert_or_bump_item(sample_text("rust backend code")).unwrap();
        let item2 = db.insert_or_bump_item(sample_text("grocery list")).unwrap();
        db.assign_to_collection(&item1.id, Some(&col.id)).unwrap();
        db.toggle_pin(&item1.id).unwrap();

        let found = db
            .get_items(ItemQuery {
                search: Some("rust".into()),
                ..Default::default()
            })
            .unwrap();
        assert_eq!(found.len(), 1);
        assert_eq!(found[0].id, item1.id);

        let cleared = db.clear_history(true, true).unwrap();
        assert_eq!(cleared, 1);
        let remaining = db.get_items(ItemQuery::default()).unwrap();
        assert_eq!(remaining.len(), 1);
        assert_eq!(remaining[0].id, item1.id);
        assert!(db.get_item(&item2.id).is_err());
    }
}
