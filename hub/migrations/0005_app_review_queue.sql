ALTER TABLE apps ADD COLUMN review_status TEXT NOT NULL DEFAULT 'approved' CHECK(review_status IN ('pending','approved','rejected'));
ALTER TABLE apps ADD COLUMN submitted_at TEXT;
