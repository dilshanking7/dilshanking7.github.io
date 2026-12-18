PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
 id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE,
 username TEXT NOT NULL UNIQUE COLLATE NOCASE, display_name TEXT NOT NULL,
 avatar_key TEXT, bio TEXT, role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('user','creator','admin')),
 email_verified_at TEXT,
 account_status TEXT NOT NULL DEFAULT 'pending' CHECK(account_status IN ('pending','active','suspended','deleted')),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS apps (
 id TEXT PRIMARY KEY, owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL, tagline TEXT, description TEXT,
 category TEXT NOT NULL DEFAULT 'other', icon_key TEXT, source_url TEXT, demo_url TEXT,
 visibility TEXT NOT NULL DEFAULT 'public' CHECK(visibility IN ('public','unlisted','private')),
 status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published','archived')),
 review_status TEXT NOT NULL DEFAULT 'approved' CHECK(review_status IN ('pending','approved','rejected')),
 submitted_at TEXT,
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


-- Secure creator identity, sessions, rate limits and moderated publishing.
CREATE TABLE IF NOT EXISTS auth_identities (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 provider TEXT NOT NULL CHECK(provider IN ('email_magic_link','google')),
 provider_subject TEXT NOT NULL, verified_at TEXT,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 UNIQUE(provider,provider_subject), UNIQUE(user_id,provider)
);
CREATE TABLE IF NOT EXISTS auth_challenges (
 id TEXT PRIMARY KEY, email TEXT NOT NULL COLLATE NOCASE,
 user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
 purpose TEXT NOT NULL CHECK(purpose IN ('signup','login','email_change')),
 token_hash TEXT NOT NULL UNIQUE, attempts INTEGER NOT NULL DEFAULT 0 CHECK(attempts BETWEEN 0 AND 10),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 expires_at TEXT NOT NULL, consumed_at TEXT
);
CREATE TABLE IF NOT EXISTS auth_sessions (
 token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 expires_at TEXT NOT NULL, last_seen_at TEXT, revoked_at TEXT
);
CREATE TABLE IF NOT EXISTS auth_rate_limits (
 bucket_hash TEXT NOT NULL, action TEXT NOT NULL, window_started_at TEXT NOT NULL,
 attempts INTEGER NOT NULL DEFAULT 0, blocked_until TEXT,
 PRIMARY KEY(bucket_hash,action,window_started_at)
);
CREATE TABLE IF NOT EXISTS upload_submissions (
 id TEXT PRIMARY KEY, owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 original_filename TEXT NOT NULL, declared_mime TEXT, detected_mime TEXT,
 byte_size INTEGER NOT NULL CHECK(byte_size>0), sha256 TEXT NOT NULL,
 private_object_key TEXT NOT NULL UNIQUE,
 status TEXT NOT NULL DEFAULT 'quarantined'
 CHECK(status IN ('quarantined','scanning','pending_review','approved','rejected','removed')),
 moderation_note TEXT, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 reviewed_at TEXT, reviewer_id TEXT REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS download_assets (
 id TEXT PRIMARY KEY, upload_id TEXT NOT NULL UNIQUE REFERENCES upload_submissions(id) ON DELETE CASCADE,
 platform TEXT NOT NULL CHECK(platform IN ('web','android','windows','other')),
 version TEXT NOT NULL, public_object_key TEXT NOT NULL UNIQUE, sha256 TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','published','withdrawn')),
 published_at TEXT, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS game_progress (
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, game_slug TEXT NOT NULL,
 progress_json TEXT NOT NULL DEFAULT '{}', best_score INTEGER, completed_count INTEGER NOT NULL DEFAULT 0,
 updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 PRIMARY KEY(user_id,game_slug)
);
CREATE TABLE IF NOT EXISTS audit_events (
 id TEXT PRIMARY KEY, actor_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
 event_type TEXT NOT NULL, target_type TEXT, target_id TEXT,
 details_json TEXT NOT NULL DEFAULT '{}',
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_auth_challenges_email_purpose ON auth_challenges(email,purpose,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_auth_sessions_user_expiry ON auth_sessions(user_id,expires_at);
CREATE INDEX IF NOT EXISTS idx_uploads_owner_status ON upload_submissions(owner_id,status,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_uploads_review_queue ON upload_submissions(status,created_at);
CREATE INDEX IF NOT EXISTS idx_download_assets_public ON download_assets(status,platform,published_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_events_created ON audit_events(created_at DESC);

-- Privacy-first anonymous analytics (migration 0003).
CREATE TABLE IF NOT EXISTS analytics_visitors (
 visitor_hash TEXT PRIMARY KEY,
 first_seen_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 last_seen_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS analytics_pageviews (
 id TEXT PRIMARY KEY,
 visitor_hash TEXT NOT NULL REFERENCES analytics_visitors(visitor_hash) ON DELETE CASCADE,
 path TEXT NOT NULL,
 viewed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 day TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_analytics_pageviews_day ON analytics_pageviews(day);
CREATE INDEX IF NOT EXISTS idx_analytics_pageviews_path_day ON analytics_pageviews(path,day);
CREATE INDEX IF NOT EXISTS idx_analytics_pageviews_visitor ON analytics_pageviews(visitor_hash,day);

-- Developer community feed (migration 0004).
CREATE TABLE IF NOT EXISTS community_posts (
 id TEXT PRIMARY KEY, author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 body TEXT NOT NULL CHECK(length(body) BETWEEN 1 AND 2000), project_title TEXT, project_url TEXT,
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
 id TEXT PRIMARY KEY, post_id TEXT NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
 author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 body TEXT NOT NULL CHECK(length(body) BETWEEN 1 AND 1000),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_community_posts_feed ON community_posts(status,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_community_posts_author ON community_posts(author_id,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_community_likes_user ON community_likes(user_id,post_id);
CREATE INDEX IF NOT EXISTS idx_community_comments_post ON community_comments(post_id,created_at);


-- Persistent sign-in history and creator notifications (migration 0005).
ALTER TABLE users ADD COLUMN email_notifications INTEGER NOT NULL DEFAULT 1;
CREATE TABLE IF NOT EXISTS auth_login_events (id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,provider TEXT NOT NULL,user_agent TEXT NOT NULL DEFAULT '',created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')));
CREATE INDEX IF NOT EXISTS idx_auth_login_events_user ON auth_login_events(user_id,created_at DESC);
CREATE TABLE IF NOT EXISTS notifications (id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,type TEXT NOT NULL,title TEXT NOT NULL,message TEXT NOT NULL,href TEXT NOT NULL DEFAULT '/hub/dashboard/notifications/',read_at TEXT,email_status TEXT NOT NULL DEFAULT 'pending',email_id TEXT,email_error TEXT,created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')));
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id,created_at DESC);
CREATE TABLE IF NOT EXISTS blog_likes (blog_id TEXT NOT NULL REFERENCES blogs(id) ON DELETE CASCADE,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),PRIMARY KEY(blog_id,user_id));
