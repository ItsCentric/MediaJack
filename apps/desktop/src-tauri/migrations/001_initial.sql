PRAGMA foreign_keys = ON;

CREATE TABLE meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE media_type (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  has_episodes INTEGER NOT NULL DEFAULT 0,
  has_sessions INTEGER NOT NULL DEFAULT 0,
  has_location INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE status (
  id TEXT PRIMARY KEY,
  media_type TEXT NOT NULL REFERENCES media_type(id),
  name TEXT NOT NULL,
  base_type TEXT NOT NULL CHECK (base_type IN
    ('wishlist','planned','active','paused','stopped','finished')),
  scope TEXT NOT NULL CHECK (scope IN ('item','run')),
  color TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_builtin INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER
);

CREATE TABLE franchise (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER
);

CREATE TABLE item (
  id TEXT PRIMARY KEY,
  media_type TEXT NOT NULL REFERENCES media_type(id),
  title TEXT NOT NULL,
  sort_title TEXT,
  release_date TEXT,
  summary TEXT,
  cover_path TEXT,
  parent_item_id TEXT REFERENCES item(id),
  item_kind TEXT NOT NULL DEFAULT 'base'
    CHECK (item_kind IN ('base','dlc','expansion')),
  source_provider TEXT,
  source_external_id TEXT,
  franchise_id TEXT REFERENCES franchise(id),
  manual_status_id TEXT REFERENCES status(id),
  status_override_id TEXT REFERENCES status(id),
  rating INTEGER CHECK (rating BETWEEN 0 AND 100),
  review TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER
);
CREATE INDEX idx_item_type ON item(media_type) WHERE deleted_at IS NULL;
CREATE INDEX idx_item_source ON item(source_provider, source_external_id);
CREATE INDEX idx_item_parent ON item(parent_item_id);

CREATE TABLE season (
  id TEXT PRIMARY KEY,
  item_id TEXT NOT NULL REFERENCES item(id),
  number INTEGER NOT NULL,
  episode_count INTEGER,
  UNIQUE (item_id, number)
);

CREATE TABLE platform (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'other'
    CHECK (kind IN ('pc','console','handheld','mobile','tv','other')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_builtin INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER
);

CREATE TABLE store (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'other'
    CHECK (kind IN ('storefront','streaming','physical','other')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_builtin INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER
);

CREATE TABLE copy (
  id TEXT PRIMARY KEY,
  item_id TEXT NOT NULL REFERENCES item(id),
  ownership TEXT NOT NULL CHECK (ownership IN
    ('owned','used_to_own','borrowed','rented','subscription','not_owned')),
  is_gift INTEGER NOT NULL DEFAULT 0,
  platform_id TEXT REFERENCES platform(id),
  store_id TEXT REFERENCES store(id),
  format TEXT CHECK (format IN ('digital','physical')),
  price_cents INTEGER,
  currency TEXT,
  acquired_on TEXT,
  notes TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER
);
CREATE INDEX idx_copy_item ON copy(item_id);

CREATE TABLE run (
  id TEXT PRIMARY KEY,
  item_id TEXT NOT NULL REFERENCES item(id),
  copy_id TEXT REFERENCES copy(id),
  name TEXT,
  status_id TEXT NOT NULL REFERENCES status(id),
  platform_id TEXT REFERENCES platform(id),
  launcher_id TEXT REFERENCES store(id),
  started_on TEXT,
  finished_on TEXT,
  time_offset_seconds INTEGER NOT NULL DEFAULT 0,
  watched_where TEXT CHECK (watched_where IN ('home','theatre')),
  rating INTEGER CHECK (rating BETWEEN 0 AND 100),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER
);
CREATE INDEX idx_run_item ON run(item_id);

CREATE TABLE episode_watch (
  id TEXT PRIMARY KEY,
  run_id TEXT NOT NULL REFERENCES run(id),
  season_number INTEGER NOT NULL,
  episode_number INTEGER NOT NULL,
  watched_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER,
  UNIQUE (run_id, season_number, episode_number)
);

CREATE TABLE session (
  id TEXT PRIMARY KEY,
  run_id TEXT NOT NULL REFERENCES run(id),
  played_on TEXT NOT NULL,
  started_at INTEGER,
  ended_at INTEGER,
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  completed_run INTEGER NOT NULL DEFAULT 0,
  note TEXT,
  source TEXT NOT NULL DEFAULT 'manual'
    CHECK (source IN ('manual','timer','auto','import')),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER
);
CREATE INDEX idx_session_run ON session(run_id);
CREATE INDEX idx_session_date ON session(played_on);

CREATE TABLE attachment (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES session(id),
  kind TEXT NOT NULL CHECK (kind IN ('image','video')),
  mime TEXT,
  file_path TEXT NOT NULL,
  thumb_path TEXT,
  size_bytes INTEGER,
  content_hash TEXT,
  width INTEGER,
  height INTEGER,
  duration_seconds INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER
);

CREATE TABLE tag (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  color TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER
);

CREATE TABLE item_tag (
  item_id TEXT NOT NULL REFERENCES item(id),
  tag_id TEXT NOT NULL REFERENCES tag(id),
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER,
  PRIMARY KEY (item_id, tag_id)
);

CREATE TABLE list (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  is_smart INTEGER NOT NULL DEFAULT 0,
  filter_json TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER
);

CREATE TABLE list_item (
  list_id TEXT NOT NULL REFERENCES list(id),
  item_id TEXT NOT NULL REFERENCES item(id),
  position INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER,
  PRIMARY KEY (list_id, item_id)
);

CREATE TABLE custom_field (
  id TEXT PRIMARY KEY,
  media_type TEXT NOT NULL REFERENCES media_type(id),
  name TEXT NOT NULL,
  field_type TEXT NOT NULL CHECK (field_type IN
    ('text','number','date','checkbox','select','multiselect')),
  options_json TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER
);

CREATE TABLE custom_field_value (
  item_id TEXT NOT NULL REFERENCES item(id),
  field_id TEXT NOT NULL REFERENCES custom_field(id),
  value_json TEXT,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER,
  PRIMARY KEY (item_id, field_id)
);

CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL
);

CREATE TABLE metadata_cache (
  provider TEXT NOT NULL,
  external_id TEXT NOT NULL,
  json TEXT NOT NULL,
  fetched_at INTEGER NOT NULL,
  PRIMARY KEY (provider, external_id)
);

CREATE TABLE tracked_executable (
  id TEXT PRIMARY KEY,
  item_id TEXT REFERENCES item(id),
  exe_path TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE change_log (
  id TEXT PRIMARY KEY,
  device_id TEXT NOT NULL,
  hlc TEXT NOT NULL,
  table_name TEXT NOT NULL,
  row_id TEXT NOT NULL,
  field TEXT NOT NULL,
  value_json TEXT,
  synced INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_changelog_pending ON change_log(synced, hlc);
