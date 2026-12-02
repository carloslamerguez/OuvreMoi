/**
 * Migration 0001 — schéma complet V1 (cf. docs/ARCHITECTURE.md §4).
 * Toutes les tables sont créées dès maintenant pour que les étapes suivantes
 * n'aient pas besoin de restructurer les données déjà saisies.
 */
export const up = `
CREATE TABLE species (
  id TEXT PRIMARY KEY,
  name_fr TEXT NOT NULL,
  short TEXT,
  sort INTEGER NOT NULL DEFAULT 100,
  is_favorite INTEGER NOT NULL DEFAULT 0,
  archived INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);

CREATE TABLE trips (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  start_date TEXT, end_date TEXT,
  country TEXT, notes TEXT,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER
);

CREATE TABLE stations (
  code TEXT PRIMARY KEY,
  provider TEXT NOT NULL CHECK (provider IN ('hubeau_hydro','hubeau_temp')),
  label TEXT NOT NULL, river TEXT,
  lat REAL NOT NULL, lon REAL NOT NULL,
  has_height INTEGER, has_flow INTEGER,
  active INTEGER,
  fetched_at INTEGER NOT NULL
);

CREATE TABLE spots (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  lat REAL NOT NULL, lon REAL NOT NULL,
  radius_m INTEGER NOT NULL DEFAULT 500,
  water_type TEXT CHECK (water_type IN ('river','pond','lake','canal','reservoir','sea','other')),
  fish_category TEXT CHECK (fish_category IN ('1','2','none','unknown')),
  access_notes TEXT,
  parking_lat REAL, parking_lon REAL,
  notes TEXT,
  hydro_station_code TEXT REFERENCES stations(code),
  temp_station_code TEXT REFERENCES stations(code),
  trip_id TEXT REFERENCES trips(id),
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER
);

CREATE TABLE spot_rules (
  id TEXT PRIMARY KEY,
  spot_id TEXT NOT NULL REFERENCES spots(id) ON DELETE CASCADE,
  species_id TEXT REFERENCES species(id),
  min_size_cm REAL, max_size_cm REAL,
  season_start TEXT, season_end TEXT,
  daily_quota INTEGER,
  no_kill INTEGER NOT NULL DEFAULT 0,
  reserve_notes TEXT, notes TEXT,
  updated_at INTEGER NOT NULL
);

CREATE TABLE photos (
  id TEXT PRIMARY KEY,
  owner_type TEXT NOT NULL CHECK (owner_type IN ('catch','spot','lure','session')),
  owner_id TEXT NOT NULL,
  uri TEXT NOT NULL,
  width INTEGER, height INTEGER,
  taken_at INTEGER,
  sort INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_photos_owner ON photos(owner_type, owner_id);

CREATE TABLE lures (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('soft_jighead','soft_texas','swimbait','jig','spoon','spinner',
        'crankbait','jerkbait','minnow','topwater','spinnerbait','chatterbait','blade','fly','other')),
  brand TEXT, model TEXT, color TEXT,
  weight_g REAL, length_cm REAL,
  hook_notes TEXT, notes TEXT,
  photo_id TEXT REFERENCES photos(id),
  in_bag INTEGER NOT NULL DEFAULT 0,
  is_favorite INTEGER NOT NULL DEFAULT 0,
  archived INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER
);

CREATE TABLE rigs (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  rod TEXT, reel TEXT, main_line TEXT, leader TEXT, notes TEXT,
  in_bag INTEGER NOT NULL DEFAULT 0,
  archived INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER
);

CREATE TABLE conditions (
  id TEXT PRIMARY KEY,
  context TEXT NOT NULL CHECK (context IN ('catch','event','session_start','session_end')),
  at INTEGER NOT NULL,
  lat REAL, lon REAL,
  wx_status TEXT NOT NULL DEFAULT 'pending',
  wx_source TEXT, wx_fetched_at INTEGER,
  air_temp_c REAL,
  pressure_msl_hpa REAL,
  pressure_d3h_hpa REAL, pressure_trend_3h TEXT,
  pressure_d12h_hpa REAL, pressure_trend_12h TEXT,
  wind_kmh REAL, gust_kmh REAL, wind_dir_deg REAL,
  cloud_pct REAL, precip_mm REAL, weather_code INTEGER,
  astro_status TEXT NOT NULL DEFAULT 'pending',
  sunrise INTEGER, sunset INTEGER,
  civil_dawn INTEGER, civil_dusk INTEGER, nautical_dawn INTEGER, nautical_dusk INTEGER,
  sun_alt_deg REAL,
  light TEXT CHECK (light IN ('night','dawn','day','dusk')),
  moon_phase REAL, moon_phase_name TEXT, moon_illum REAL, moon_alt_deg REAL,
  solunar TEXT CHECK (solunar IN ('major','minor','none')),
  solunar_minutes_to_peak INTEGER,
  hydro_status TEXT NOT NULL DEFAULT 'pending',
  hydro_source TEXT, hydro_fetched_at INTEGER,
  hydro_station_code TEXT REFERENCES stations(code),
  hydro_station_km REAL,
  hydro_obs_at INTEGER,
  height_m REAL, height_d24h_m REAL, height_trend_24h TEXT,
  flow_m3s REAL, flow_d24h_pct REAL, flow_trend_24h TEXT,
  water_temp_status TEXT NOT NULL DEFAULT 'pending',
  water_temp_source TEXT,
  water_temp_c REAL,
  water_temp_station_code TEXT,
  raw_json TEXT,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE INDEX idx_conditions_at ON conditions(at);

CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  started_at INTEGER NOT NULL, ended_at INTEGER,
  tz TEXT NOT NULL,
  spot_id TEXT REFERENCES spots(id),
  trip_id TEXT REFERENCES trips(id),
  technique TEXT NOT NULL CHECK (technique IN ('bank','wading','float_tube','boat')),
  target_species_id TEXT REFERENCES species(id),
  companions TEXT,
  rig_id TEXT REFERENCES rigs(id),
  track_enabled INTEGER NOT NULL DEFAULT 0,
  start_conditions_id TEXT REFERENCES conditions(id),
  end_conditions_id TEXT REFERENCES conditions(id),
  is_quick INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER
);
CREATE INDEX idx_sessions_started ON sessions(started_at);

CREATE TABLE lure_changes (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  lure_id TEXT REFERENCES lures(id),
  rig_id TEXT REFERENCES rigs(id),
  at INTEGER NOT NULL
);
CREATE INDEX idx_lure_changes ON lure_changes(session_id, at);

CREATE TABLE track_points (
  session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  t INTEGER NOT NULL, lat REAL NOT NULL, lon REAL NOT NULL,
  acc_m REAL, speed_ms REAL,
  PRIMARY KEY (session_id, t)
) WITHOUT ROWID;

CREATE TABLE events (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('catch','strike','follow','lost')),
  occurred_at INTEGER NOT NULL, tz TEXT NOT NULL,
  session_id TEXT REFERENCES sessions(id),
  spot_id TEXT REFERENCES spots(id),
  lat REAL, lon REAL, acc_m REAL,
  loc_status TEXT NOT NULL CHECK (loc_status IN ('precise','last_known','none')),
  species_id TEXT REFERENCES species(id),
  lure_id TEXT REFERENCES lures(id),
  rig_id TEXT REFERENCES rigs(id),
  conditions_id TEXT REFERENCES conditions(id),
  notes TEXT,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER
);
CREATE INDEX idx_events_time ON events(occurred_at);
CREATE INDEX idx_events_session ON events(session_id, kind);
CREATE INDEX idx_events_species ON events(species_id, kind);

CREATE TABLE catches (
  event_id TEXT PRIMARY KEY REFERENCES events(id) ON DELETE CASCADE,
  length_cm REAL, weight_g REAL,
  released INTEGER,
  depth_m REAL,
  bottom_depth_m REAL,
  water_column TEXT CHECK (water_column IN ('bottom','midwater','surface')),
  needs_review INTEGER NOT NULL DEFAULT 1,
  marked_complete INTEGER NOT NULL DEFAULT 0,
  cover_photo_id TEXT REFERENCES photos(id)
);
CREATE INDEX idx_catches_length ON catches(length_cm);

CREATE TABLE weather_hours (
  cell TEXT NOT NULL,
  hour INTEGER NOT NULL,
  is_forecast INTEGER NOT NULL,
  air_temp_c REAL, pressure_msl_hpa REAL, wind_kmh REAL, gust_kmh REAL,
  wind_dir_deg REAL, cloud_pct REAL, precip_mm REAL, weather_code INTEGER,
  fetched_at INTEGER NOT NULL,
  PRIMARY KEY (cell, hour)
) WITHOUT ROWID;

CREATE TABLE hydro_obs (
  station_code TEXT NOT NULL, t INTEGER NOT NULL,
  height_m REAL, flow_m3s REAL, source TEXT NOT NULL,
  PRIMARY KEY (station_code, t)
) WITHOUT ROWID;

CREATE TABLE jobs (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('wx','hydro','water_temp','geo_refine','session_effort')),
  ref_id TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  next_at INTEGER NOT NULL,
  last_error TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_jobs_next ON jobs(next_at);

INSERT INTO species (id, name_fr, short, sort, is_favorite) VALUES
  ('pike',          'Brochet',             'BRO', 10, 1),
  ('brown_trout',   'Truite fario',        'TRF', 20, 1),
  ('rainbow_trout', 'Truite arc-en-ciel',  'TAC', 30, 1),
  ('perch',         'Perche',              'PER', 40, 1),
  ('zander',        'Sandre',              'SAN', 50, 1),
  ('black_bass',    'Black-bass',          'BBA', 60, 1),
  ('chub',          'Chevesne',            'CHE', 70, 1),
  ('wels',          'Silure',              'SIL', 80, 0),
  ('asp',           'Aspe',                'ASP', 90, 0),
  ('grayling',      'Ombre',               'OMB', 100, 0),
  ('salmon',        'Saumon',              'SAU', 110, 0),
  ('char',          'Omble',               'OMC', 120, 0),
  ('carp',          'Carpe',               'CAR', 130, 0),
  ('other',         'Autre',               'AUT', 999, 0);
`;
