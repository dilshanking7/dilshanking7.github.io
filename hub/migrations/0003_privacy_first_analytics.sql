-- Privacy-first DK7 Hub analytics. No raw IPs, emails, or full referrer URLs are stored.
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
