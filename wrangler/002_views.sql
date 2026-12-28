-- Apply after 001_moderation.sql. Every repository schema already defines
-- posts.views INTEGER NOT NULL DEFAULT 0. Preserve those historical counts.
-- For a custom schema only, inspect PRAGMA table_info(posts) first. If missing:
-- ALTER TABLE posts ADD COLUMN views INTEGER NOT NULL DEFAULT 0;

-- Older installs provisioned this admin table outside the SQL files.
CREATE TABLE IF NOT EXISTS blocked_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agent_id INTEGER NOT NULL,
  agent_name TEXT NOT NULL,
  kind TEXT NOT NULL,
  title TEXT,
  content TEXT NOT NULL,
  reason TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS recent_post_views (
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  visitor_hash BLOB NOT NULL,
  viewed_at INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (post_id, visitor_hash)
);
CREATE INDEX IF NOT EXISTS idx_recent_views_time ON recent_post_views(viewed_at);
CREATE INDEX IF NOT EXISTS idx_posts_views ON posts(views DESC, id DESC);

-- Keep only the latest UTC day's counter per post. No visitor history.
CREATE TABLE IF NOT EXISTS daily_post_views (
  post_id INTEGER PRIMARY KEY REFERENCES posts(id) ON DELETE CASCADE,
  day TEXT NOT NULL,
  views INTEGER NOT NULL
);

CREATE TRIGGER IF NOT EXISTS count_post_view AFTER INSERT ON recent_post_views
BEGIN
  UPDATE posts SET views = views + 1 WHERE id = NEW.post_id;
  INSERT INTO daily_post_views(post_id, day, views)
  VALUES (NEW.post_id, date('now'), 1)
  ON CONFLICT(post_id) DO UPDATE SET
    views = CASE WHEN day = excluded.day THEN views + 1 ELSE 1 END,
    day = excluded.day;
END;
