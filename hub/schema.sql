PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
 id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE,
 username TEXT NOT NULL UNIQUE COLLATE NOCASE, display_name TEXT NOT NULL,
 avatar_key TEXT, bio TEXT, role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('user','creator','admin')),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS apps (
 id TEXT PRIMARY KEY, owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL, tagline TEXT, description TEXT,
 category TEXT NOT NULL DEFAULT 'other', icon_key TEXT, source_url TEXT, demo_url TEXT,
 visibility TEXT NOT NULL DEFAULT 'public' CHECK(visibility IN ('public','unlisted','private')),
 status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published','archived')),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS user_sites (
 id TEXT PRIMARY KEY, owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 slug TEXT NOT NULL UNIQUE, title TEXT NOT NULL, description TEXT,
 bucket_prefix TEXT NOT NULL UNIQUE, custom_domain TEXT UNIQUE,
 visibility TEXT NOT NULL DEFAULT 'public' CHECK(visibility IN ('public','private')),
 status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published','suspended')),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS blogs (
 id TEXT PRIMARY KEY, author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 slug TEXT NOT NULL UNIQUE, title TEXT NOT NULL, excerpt TEXT, body_md TEXT NOT NULL DEFAULT '',
 cover_key TEXT, status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published','archived')),
 published_at TEXT, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS ideas (
 id TEXT PRIMARY KEY, author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 title TEXT NOT NULL, problem TEXT NOT NULL, proposed_solution TEXT,
 category TEXT NOT NULL DEFAULT 'other',
 status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','in_progress','shipped','closed')),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS comments (
 id TEXT PRIMARY KEY, author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 target_type TEXT NOT NULL CHECK(target_type IN ('app','blog','idea','game')),
 target_id TEXT NOT NULL, parent_id TEXT REFERENCES comments(id) ON DELETE CASCADE,
 body TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS games (
 id TEXT PRIMARY KEY, owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL, description TEXT,
 genre TEXT NOT NULL DEFAULT 'other', cover_key TEXT, entry_key TEXT NOT NULL,
 visibility TEXT NOT NULL DEFAULT 'public' CHECK(visibility IN ('public','unlisted','private')),
 status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published','archived')),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_apps_owner_status ON apps(owner_id,status);
CREATE INDEX IF NOT EXISTS idx_apps_category_status ON apps(category,status);
CREATE INDEX IF NOT EXISTS idx_sites_owner ON user_sites(owner_id);
CREATE INDEX IF NOT EXISTS idx_blogs_author_status ON blogs(author_id,status);
CREATE INDEX IF NOT EXISTS idx_blogs_published ON blogs(published_at DESC);
CREATE INDEX IF NOT EXISTS idx_ideas_author_status ON ideas(author_id,status);
CREATE INDEX IF NOT EXISTS idx_comments_target ON comments(target_type,target_id,created_at);
CREATE INDEX IF NOT EXISTS idx_games_owner_status ON games(owner_id,status);
