-- DK7 Hub migration 0006: track actual notification email delivery results.
ALTER TABLE notifications ADD COLUMN email_status TEXT NOT NULL DEFAULT 'pending';
ALTER TABLE notifications ADD COLUMN email_id TEXT;
ALTER TABLE notifications ADD COLUMN email_error TEXT;
