-- DK7 Hub creator security foundation.
-- This migration adds storage for future verified accounts, sessions,
-- abuse controls, moderation, public downloads and cross-device game progress.
-- It does NOT enable registration, uploads or downloads by itself.

ALTER TABLE users ADD COLUMN email_verified_at TEXT;
ALTER TABLE users ADD COLUMN account_status TEXT NOT NULL DEFAULT 'pending'
  CHECK(account_status IN ('pending','active','suspended','deleted'));

CREATE TABLE IF NOT EXISTS auth_identities (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK(provider IN ('email_magic_link','google')),
  provider_subject TEXT NOT NULL,
  verified_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(provider, provider_subject),
  UNIQUE(user_id, provider)
);

CREATE TABLE IF NOT EXISTS auth_challenges (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL COLLATE NOCASE,
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  purpose TEXT NOT NULL CHECK(purpose IN ('signup','login','email_change')),
  token_hash TEXT NOT NULL UNIQUE,
  attempts INTEGER NOT NULL DEFAULT 0 CHECK(attempts BETWEEN 0 AND 10),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  expires_at TEXT NOT NULL,
  consumed_at TEXT
);

CREATE TABLE IF NOT EXISTS auth_sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  expires_at TEXT NOT NULL,
  last_seen_at TEXT,
  revoked_at TEXT
);

CREATE TABLE IF NOT EXISTS auth_rate_limits (
  bucket_hash TEXT NOT NULL,
  action TEXT NOT NULL,
  window_started_at TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  blocked_until TEXT,
  PRIMARY KEY(bucket_hash, action, window_started_at)
);

CREATE TABLE IF NOT EXISTS upload_submissions (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  original_filename TEXT NOT NULL,
  declared_mime TEXT,
  detected_mime TEXT,
  byte_size INTEGER NOT NULL CHECK(byte_size > 0),
  sha256 TEXT NOT NULL,
  private_object_key TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'quarantined'
    CHECK(status IN ('quarantined','scanning','pending_review','approved','rejected','removed')),
  moderation_note TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  reviewed_at TEXT,
  reviewer_id TEXT REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS download_assets (
  id TEXT PRIMARY KEY,
  upload_id TEXT NOT NULL UNIQUE REFERENCES upload_submissions(id) ON DELETE CASCADE,
  platform TEXT NOT NULL CHECK(platform IN ('web','android','windows','other')),
  version TEXT NOT NULL,
  public_object_key TEXT NOT NULL UNIQUE,
  sha256 TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK(status IN ('pending','published','withdrawn')),
  published_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS game_progress (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  game_slug TEXT NOT NULL,
  progress_json TEXT NOT NULL DEFAULT '{}',
  best_score INTEGER,
  completed_count INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY(user_id, game_slug)
);

CREATE TABLE IF NOT EXISTS audit_events (
  id TEXT PRIMARY KEY,
  actor_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  target_type TEXT,
  target_id TEXT,
  details_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE INDEX IF NOT EXISTS idx_auth_challenges_email_purpose
  ON auth_challenges(email, purpose, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_auth_sessions_user_expiry
  ON auth_sessions(user_id, expires_at);
CREATE INDEX IF NOT EXISTS idx_uploads_owner_status
  ON upload_submissions(owner_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_uploads_review_queue
  ON upload_submissions(status, created_at);
CREATE INDEX IF NOT EXISTS idx_download_assets_public
  ON download_assets(status, platform, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_events_created
  ON audit_events(created_at DESC);
