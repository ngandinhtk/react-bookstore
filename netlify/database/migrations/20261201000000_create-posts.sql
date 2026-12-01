CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY,
  book_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  body TEXT NOT NULL,
  spoiler BOOLEAN NOT NULL,
  parent_id TEXT REFERENCES posts(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  seq BIGSERIAL
);
CREATE INDEX IF NOT EXISTS posts_book ON posts (book_id, created_at, seq);
