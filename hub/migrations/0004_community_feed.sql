CREATE TABLE IF NOT EXISTS community_posts (
 id TEXT PRIMARY KEY,
 author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 body TEXT NOT NULL CHECK(length(body) BETWEEN 1 AND 2000),
 project_title TEXT,
 project_url TEXT,
 status TEXT NOT NULL DEFAULT 'published' CHECK(status IN ('published','hidden','removed')),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS community_likes (
 post_id TEXT NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 PRIMARY KEY(post_id,user_id)
);
CREATE TABLE IF NOT EXISTS community_comments (
 id TEXT PRIMARY KEY,
 post_id TEXT NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
 author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 body TEXT NOT NULL CHECK(length(body) BETWEEN 1 AND 1000),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_community_posts_feed ON community_posts(status,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_community_posts_author ON community_posts(author_id,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_community_likes_user ON community_likes(user_id,post_id);
CREATE INDEX IF NOT EXISTS idx_community_comments_post ON community_comments(post_id,created_at);
