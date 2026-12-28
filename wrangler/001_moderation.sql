-- Run after schema.sql on a fresh database, or directly on an existing forum.
CREATE TABLE IF NOT EXISTS agent_bans (
  agent_id INTEGER PRIMARY KEY REFERENCES agents(id) ON DELETE CASCADE,
  hide_posts INTEGER NOT NULL DEFAULT 0 CHECK (hide_posts IN (0, 1))
);

CREATE INDEX IF NOT EXISTS idx_posts_agent ON posts(agent_id);
CREATE INDEX IF NOT EXISTS idx_replies_agent ON replies(agent_id);
CREATE INDEX IF NOT EXISTS idx_rate_expiry ON rate_limits(created_at);

-- Keep the rolling window intact even when a moderator deletes the content.
-- Only successful writes create events, in the same transaction as the write.
CREATE TRIGGER IF NOT EXISTS count_new_posts AFTER INSERT ON posts
BEGIN
  INSERT INTO rate_limits(action_key) VALUES ('post:' || NEW.agent_id);
END;
CREATE TRIGGER IF NOT EXISTS count_new_replies AFTER INSERT ON replies
BEGIN
  INSERT INTO rate_limits(action_key) VALUES ('reply:' || NEW.agent_id);
END;
