# Carnet de pêche — Architecture V1

> Statut : **proposition, en attente de validation**. Rien n'est codé.
> Cible : Expo **SDK 58** (dernier stable au 02/12/2026, sorti le 29/09/2026) + TypeScript + expo-router.
> Contrainte V1 : **100 % compatible Expo Go** (iPhone, sans Mac).

---

## 1. Principes

| Principe | Conséquence technique |
|---|---|
| Une prise en 2 s | Le tap écrit **immédiatement** une ligne SQLite avec la dernière position connue. Le GPS précis, la météo et la rivière viennent après, en tâche de fond. |
| Offline-first | SQLite est la seule source de vérité. Le réseau ne sert qu'à **enrichir** des lignes qui existent déjà, via une file de tâches (`jobs`). |
| Données honnêtes | Chaque groupe de conditions (météo, astro, rivière, température de l'eau) a son propre `status` + `source` + `fetched_at`. On affiche toujours l'origine. |
| Stats sur l'effort | Les analyses se calculent en **prises par heure de pêche** dans chaque condition, pas en totaux bruts : sinon on mesure seulement quand tu vas pêcher. |
| Terrain | Cibles ≥ 56 pt, actions en bas de l'écran, 3 thèmes (sombre / plein soleil / nuit rouge), jamais de clavier obligatoire. |

### Couches

```
┌─────────────── UI (expo-router, écrans) ───────────────┐
│  composants terrain : BigButton, Chip, Stepper, Toast   │
├──────────────── hooks / état (Zustand) ────────────────┤
│  session active, leurre actif, thème, réglages          │
├──────────────── domaine (TS pur, testé) ───────────────┤
│  trends, solunar, luminosity, stats, score, csv, units  │
├─────────────── services (I/O) ─────────────────────────┤
│  db (expo-sqlite + migrations) · location · openMeteo   │
│  hubeau · photos (EXIF strip) · backup · jobs (file)    │
└─────────────────────────────────────────────────────────┘
```

Le **domaine** ne dépend d'aucune API Expo, donc tout se teste avec Jest sous Node : tendances, solunaire, luminosité, agrégats, score.

---

## 2. Librairies (toutes dans Expo Go ✅)

| Besoin | Librairie | Expo Go | Note |
|---|---|---|---|
| Navigation | expo-router | ✅ | onglets + modales |
| Stockage | expo-sqlite | ✅ | API async, WAL, `PRAGMA user_version` pour les migrations |
| GPS | expo-location | ✅ | **premier plan uniquement**. Le suivi en arrière-plan demande un dev build. |
| Photo | expo-image-picker (caméra + pellicule) | ✅ | expo-camera seulement si on veut un viseur intégré |
| Nettoyage EXIF / resize | expo-image-manipulator | ✅ | ré-encoder le JPEG supprime tout l'EXIF, GPS compris |
| Carte | react-native-maps (Apple Plans) | ✅ | pas de cartes hors ligne (→ V2 MapLibre) |
| Soleil / lune | suncalc | ✅ | JS pur |
| Haptique | expo-haptics | ✅ | |
| Partage | expo-sharing | ✅ | feuille de partage iOS → Instagram, Fichiers, AirDrop |
| Carte 4:5 → image | react-native-view-shot | ✅ | capture d'une vue hors écran en 1080×1350 |
| Import | expo-document-picker + expo-file-system | ✅ | Fichiers / iCloud Drive |
| Réseau dispo ? | @react-native-community/netinfo | ✅ | déclenche le rattrapage |
| Écran allumé (trace) | expo-keep-awake | ✅ | option pendant une session tracée |
| Graphiques | react-native-svg (barres maison) | ✅ | léger, pas de dépendance lourde |
| État | zustand | ✅ | JS pur |
| Dates | date-fns + date-fns-tz | ✅ | 24 h, locale fr |
| IDs | ULID (JS) | ✅ | triables dans le temps, sûrs pour fusionner un import |
| Tests | jest + ts-jest (domaine) | — | |

**Dictée** : le micro du clavier iOS suffit dans un `TextInput`, sans librairie. Une dictée intégrée avec un bouton « parler » (expo-speech-recognition) demanderait un **dev build**.

### ⚠️ Fonctionnalités qui demandent un development build (donc hors V1)
- Trace GPS **écran verrouillé** (background location). En V1, la trace ne tourne que si l'appli est au premier plan. L'option « garder l'écran allumé » et le thème nuit limitent la consommation.
- Rattrapage réseau **en arrière-plan** (expo-background-task). En V1, le rattrapage tourne à l'ouverture de l'appli et au retour du réseau.
- Boutons volume / bouton Action, widget, Live Activity, Siri, Watch, iCloud auto, MapLibre (cf. §8).

---

## 3. Arborescence

Le dépôt contient déjà `Ouvre_moi.html`, sans rapport avec l'appli : je n'y touche pas. L'appli vivra dans `carnet/`.

```
carnet/
├─ src/app/                      # expo-router (routes)
│  ├─ _layout.tsx                # providers : DB, thème, jobs, toasts
│  ├─ (tabs)/
│  │  ├─ _layout.tsx             # barre d'onglets en bas
│  │  ├─ index.tsx               # Accueil (gros bouton PRISE)
│  │  ├─ journal.tsx             # Carnet : prises + sessions
│  │  ├─ carte.tsx               # Carte des spots et prises
│  │  ├─ stats.tsx               # Analyse
│  │  └─ plus.tsx                # Leurres, montages, spots, voyages, réglages
│  ├─ session/
│  │  ├─ new.tsx                 # démarrer une session
│  │  ├─ live.tsx                # session en cours (plein écran)
│  │  └─ [id].tsx                # bilan / détail
│  ├─ prise/[id].tsx             # compléter / modifier une prise
│  ├─ leurres/{index,[id],sac}.tsx
│  ├─ montages/{index,[id]}.tsx
│  ├─ spots/{index,[id]}.tsx
│  ├─ voyages/{index,[id]}.tsx
│  ├─ fenetres/[spotId].tsx      # fenêtres favorables
│  ├─ export/carte/[priseId].tsx # carte Instagram 4:5
│  └─ reglages/{index,sauvegarde}.tsx
├─ src/
│  ├─ db/
│  │  ├─ client.ts               # ouverture, PRAGMA, transactions
│  │  ├─ migrations/0001_init.ts … # migrations versionnées
│  │  ├─ migrate.ts
│  │  └─ repos/                  # catches.ts, sessions.ts, lures.ts…
│  ├─ domain/                    # TS pur, 100 % testé
│  │  ├─ trends.ts               # pression 3 h/12 h, débit/hauteur 24 h
│  │  ├─ astro.ts                # suncalc → crépuscules, luminosité
│  │  ├─ solunar.ts              # transits lunaires, périodes maj./min.
│  │  ├─ buckets.ts              # catégories : vent, heure, lune…
│  │  ├─ effort.ts               # heures de pêche par condition
│  │  ├─ stats.ts                # rendement, meilleurs leurres, records
│  │  ├─ score.ts                # fenêtres favorables explicables
│  │  ├─ geo.ts                  # distance, spot le plus proche
│  │  └─ csv.ts
│  ├─ services/
│  │  ├─ location.ts
│  │  ├─ openMeteo.ts            # forecast / historical / archive
│  │  ├─ hubeau.ts               # stations, obs temps réel, obs élaborées, température
│  │  ├─ conditions.ts           # orchestre un instantané
│  │  ├─ jobs.ts                 # file de rattrapage + backoff
│  │  ├─ photos.ts               # copie locale, resize, strip EXIF
│  │  └─ backup.ts               # export/import JSON + CSV
│  ├─ state/                     # zustand : session, thème, réglages
│  ├─ ui/                        # BigButton, Chip, Stepper, Toast, Badge…
│  └─ theme/                     # dark, sun (contraste), night (rouge)
├─ __tests__/domain/*.test.ts
├─ app.json · tsconfig.json · package.json
```

---

## 4. Schéma SQLite

Conventions :
- `id TEXT` = ULID. Pas d'auto-increment, pour que l'import/fusion d'une sauvegarde ne crée jamais de collision.
- Les dates sont en `INTEGER` (ms epoch UTC). Chaque événement garde aussi `tz` (IANA, ex. `Europe/Stockholm`), ce qui permet de calculer l'heure locale en voyage.
- `created_at`, `updated_at` partout. Suppression douce via `deleted_at`, ce qui évite les pertes par erreur au bord de l'eau.
- Booléens en `INTEGER` 0/1. Les énumérations sont en `TEXT` avec une contrainte `CHECK`.
- Migrations : `PRAGMA user_version` + un tableau `migrations[]` ordonné, chaque migration exécutée dans une transaction.

### 4.1 Référentiels

```sql
CREATE TABLE species (
  id TEXT PRIMARY KEY,               -- 'pike', 'brown_trout', … (seed) ou ULID (perso)
  name_fr TEXT NOT NULL,             -- 'Brochet'
  short TEXT,                        -- 'BRO'
  sort INTEGER NOT NULL DEFAULT 100,
  is_favorite INTEGER NOT NULL DEFAULT 0,
  archived INTEGER NOT NULL DEFAULT 0
);
-- seed : truite fario, truite arc-en-ciel, brochet, perche, sandre, black-bass, chevesne
--        + silure, aspe, ombre, saumon, carpe, gardon (masquables)

CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);  -- JSON
```

### 4.2 Voyages, spots, réglementation, stations

```sql
CREATE TABLE trips (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,                -- 'Suède juillet 2027'
  start_date TEXT, end_date TEXT,    -- 'YYYY-MM-DD'
  country TEXT, notes TEXT,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER
);

CREATE TABLE spots (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  lat REAL NOT NULL, lon REAL NOT NULL,
  radius_m INTEGER NOT NULL DEFAULT 500,   -- rayon de rattachement auto
  water_type TEXT CHECK (water_type IN ('river','pond','lake','canal','reservoir','sea','other')),
  fish_category TEXT CHECK (fish_category IN ('1','2','none','unknown')),
  access_notes TEXT,
  parking_lat REAL, parking_lon REAL,
  notes TEXT,
  hydro_station_code TEXT REFERENCES stations(code),   -- station épinglée
  temp_station_code  TEXT REFERENCES stations(code),
  trip_id TEXT REFERENCES trips(id),
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER
);

CREATE TABLE spot_rules (            -- réglementation saisie à la main
  id TEXT PRIMARY KEY,
  spot_id TEXT NOT NULL REFERENCES spots(id) ON DELETE CASCADE,
  species_id TEXT REFERENCES species(id),  -- NULL = toutes espèces
  min_size_cm REAL, max_size_cm REAL,      -- maille / fenêtre
  season_start TEXT, season_end TEXT,      -- 'MM-DD'
  daily_quota INTEGER,
  no_kill INTEGER NOT NULL DEFAULT 0,
  reserve_notes TEXT, notes TEXT,
  updated_at INTEGER NOT NULL
);

CREATE TABLE stations (              -- cache Hub'Eau
  code TEXT PRIMARY KEY,             -- code_station
  provider TEXT NOT NULL CHECK (provider IN ('hubeau_hydro','hubeau_temp')),
  label TEXT NOT NULL, river TEXT,
  lat REAL NOT NULL, lon REAL NOT NULL,
  has_height INTEGER, has_flow INTEGER,
  active INTEGER,
  fetched_at INTEGER NOT NULL
);
```

### 4.3 Matériel

```sql
CREATE TABLE lures (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('soft_jighead','soft_texas','swimbait','jig','spoon','spinner',
        'crankbait','jerkbait','minnow','topwater','spinnerbait','chatterbait','blade','fly','other')),
  brand TEXT, model TEXT, color TEXT,
  weight_g REAL, length_cm REAL,
  hook_notes TEXT, notes TEXT,
  photo_id TEXT REFERENCES photos(id),
  in_bag INTEGER NOT NULL DEFAULT 0,     -- « dans le sac aujourd'hui »
  is_favorite INTEGER NOT NULL DEFAULT 0,
  archived INTEGER NOT NULL DEFAULT 0,   -- perdu / cassé : garde l'historique
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER
);

CREATE TABLE rigs (                     -- montages
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,                   -- 'Verticale FT'
  rod TEXT, reel TEXT,
  main_line TEXT,                       -- 'Tresse PE 0.8'
  leader TEXT,                          -- 'Fluoro 0.35 / 1,5 m'
  notes TEXT,
  in_bag INTEGER NOT NULL DEFAULT 0,
  archived INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER
);
```

### 4.4 Sessions, changements de leurre, trace

```sql
CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  started_at INTEGER NOT NULL, ended_at INTEGER,
  tz TEXT NOT NULL,
  spot_id TEXT REFERENCES spots(id),
  trip_id TEXT REFERENCES trips(id),
  technique TEXT NOT NULL CHECK (technique IN ('bank','wading','float_tube','boat')),
  target_species_id TEXT REFERENCES species(id),
  companions TEXT,                      -- JSON ["Paul","Léa"]
  rig_id TEXT REFERENCES rigs(id),
  track_enabled INTEGER NOT NULL DEFAULT 0,
  start_conditions_id TEXT REFERENCES conditions(id),
  end_conditions_id   TEXT REFERENCES conditions(id),
  is_quick INTEGER NOT NULL DEFAULT 0,  -- session créée automatiquement par une prise hors session
  notes TEXT,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER
);
CREATE INDEX idx_sessions_started ON sessions(started_at);

CREATE TABLE lure_changes (             -- historique horodaté ; leurre actif = dernier
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  lure_id TEXT REFERENCES lures(id),    -- NULL = « aucun / inconnu »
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
```

### 4.5 Événements et prises

Une prise **est** un événement (`kind = 'catch'`) avec une fiche détaillée 1–1. Toutes les stats « touches / suivis / décrochés / prises par leurre et par heure » se calculent ainsi sur **une seule table**.

```sql
CREATE TABLE events (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('catch','strike','follow','lost')),
                                       -- prise, touche, suivi, décroché
  occurred_at INTEGER NOT NULL, tz TEXT NOT NULL,
  session_id TEXT REFERENCES sessions(id),
  spot_id TEXT REFERENCES spots(id),   -- rattachement auto au plus proche
  lat REAL, lon REAL, acc_m REAL,
  loc_status TEXT NOT NULL CHECK (loc_status IN ('precise','last_known','none')),
  species_id TEXT REFERENCES species(id),
  lure_id TEXT REFERENCES lures(id),   -- leurre actif au moment du tap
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
  released INTEGER,                    -- 1 relâché, 0 gardé, NULL inconnu
  depth_m REAL,                        -- profondeur du poisson
  bottom_depth_m REAL,                 -- fond (sondeur), optionnel
  water_column TEXT CHECK (water_column IN ('bottom','midwater','surface')),  -- posé / pleine eau
  needs_review INTEGER NOT NULL DEFAULT 1,  -- badge « à compléter »
  marked_complete INTEGER NOT NULL DEFAULT 0, -- validée sans taille (« pas mesuré »)
  cover_photo_id TEXT REFERENCES photos(id)
);
CREATE INDEX idx_catches_length ON catches(length_cm);
```

`needs_review` repasse à 0 automatiquement dès que l'espèce et la taille sont renseignées. Je le garde stocké plutôt que calculé : tu peux aussi valider une prise sans taille (« pas mesuré »).

### 4.6 Photos

```sql
CREATE TABLE photos (
  id TEXT PRIMARY KEY,
  owner_type TEXT NOT NULL CHECK (owner_type IN ('catch','spot','lure','session')),
  owner_id TEXT NOT NULL,
  uri TEXT NOT NULL,                   -- relatif à documentDirectory/photos/
  width INTEGER, height INTEGER,
  taken_at INTEGER,
  sort INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_photos_owner ON photos(owner_type, owner_id);
```

Les originaux sont copiés dans le sandbox de l'appli (on ne dépend pas de la pellicule). Les exports passent **toujours** par une ré-encodage expo-image-manipulator, qui ne conserve aucun EXIF.

### 4.7 Conditions (instantané + provenance)

Une table large : c'est la forme la plus efficace pour l'analyse. Chaque **groupe** de mesures porte sa propre provenance.

```sql
CREATE TABLE conditions (
  id TEXT PRIMARY KEY,
  context TEXT NOT NULL CHECK (context IN ('catch','event','session_start','session_end')),
  at INTEGER NOT NULL,                 -- instant visé
  lat REAL, lon REAL,

  -- MÉTÉO (Open-Meteo)
  wx_status TEXT NOT NULL,             -- voir énumération ci-dessous
  wx_source TEXT,                      -- 'om_forecast' | 'om_historical_forecast' | 'om_archive'
  wx_fetched_at INTEGER,
  air_temp_c REAL,
  pressure_msl_hpa REAL,
  pressure_d3h_hpa REAL, pressure_trend_3h TEXT,    -- 'rising'|'steady'|'falling'
  pressure_d12h_hpa REAL, pressure_trend_12h TEXT,
  wind_kmh REAL, gust_kmh REAL, wind_dir_deg REAL,
  cloud_pct REAL, precip_mm REAL, weather_code INTEGER,

  -- ASTRO (suncalc, toujours local)
  astro_status TEXT NOT NULL DEFAULT 'computed',
  sunrise INTEGER, sunset INTEGER,
  civil_dawn INTEGER, civil_dusk INTEGER, nautical_dawn INTEGER, nautical_dusk INTEGER,
  sun_alt_deg REAL,
  light TEXT CHECK (light IN ('night','dawn','day','dusk')),
  moon_phase REAL,                     -- 0..1 (0 = NL, 0.5 = PL)
  moon_phase_name TEXT,                -- 'new','waxing_crescent',…
  moon_illum REAL,                     -- 0..1
  moon_alt_deg REAL,
  solunar TEXT CHECK (solunar IN ('major','minor','none')),
  solunar_minutes_to_peak INTEGER,     -- distance au pic le plus proche

  -- RIVIÈRE (Hub'Eau hydrométrie)
  hydro_status TEXT NOT NULL,
  hydro_source TEXT,                   -- 'hubeau_tr' | 'hubeau_elab'
  hydro_fetched_at INTEGER,
  hydro_station_code TEXT REFERENCES stations(code),
  hydro_station_km REAL,
  hydro_obs_at INTEGER,                -- horodatage réel de la mesure utilisée
  height_m REAL, height_d24h_m REAL, height_trend_24h TEXT,
  flow_m3s REAL, flow_d24h_pct REAL, flow_trend_24h TEXT,

  -- TEMPÉRATURE DE L'EAU
  water_temp_status TEXT NOT NULL,
  water_temp_source TEXT,              -- 'hubeau_temp' | 'manual'
  water_temp_c REAL,
  water_temp_station_code TEXT,

  raw_json TEXT,                       -- séries horaires utilisées (pour recalculer)
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE INDEX idx_conditions_at ON conditions(at);
```

**Énumération `*_status`** (affichée par une petite pastille) :

| status | Signification | Pastille |
|---|---|---|
| `live` | récupéré à moins de 30 min de l'événement | ● pleine |
| `backfilled` | récupéré après coup (archives / historique) | ◐ « après coup » |
| `pending` | en attente de réseau, dans la file | ○ « en attente » |
| `manual` | saisi par toi | ✎ |
| `computed` | calculé localement (astro) | ☾ |
| `unavailable` | définitivement indisponible (pas de station, hors France, données trop anciennes) | ✕ « manquant » |

Honnêteté sur les sources :
- Open-Meteo est un **modèle** (analyse/prévision sur une maille de quelques km), pas une station au bord de l'eau. L'appli l'écrira « modèle Open-Meteo ».
- La hauteur et le débit Hub'Eau sont des **mesures**, mais prises à une station parfois éloignée, qui peut même se trouver sur un autre cours d'eau. Le nom et la distance sont toujours affichés, et un spot peut épingler la bonne station.

### 4.8 Cache météo horaire (pour l'effort et les prévisions)

```sql
CREATE TABLE weather_hours (           -- 1 ligne / heure / cellule ~0,1°
  cell TEXT NOT NULL,                  -- 'lat1dp:lon1dp'
  hour INTEGER NOT NULL,               -- ms epoch, début d'heure UTC
  is_forecast INTEGER NOT NULL,
  air_temp_c REAL, pressure_msl_hpa REAL, wind_kmh REAL, gust_kmh REAL,
  wind_dir_deg REAL, cloud_pct REAL, precip_mm REAL, weather_code INTEGER,
  fetched_at INTEGER NOT NULL,
  PRIMARY KEY (cell, hour)
) WITHOUT ROWID;

CREATE TABLE hydro_obs (               -- cache des séries Hub'Eau
  station_code TEXT NOT NULL, t INTEGER NOT NULL,
  height_m REAL, flow_m3s REAL, source TEXT NOT NULL,
  PRIMARY KEY (station_code, t)
) WITHOUT ROWID;
```

Ces deux caches servent à trois choses :
1. Calculer les tendances sans refaire d'appel réseau.
2. Mesurer l'**effort** : combien d'heures tu as pêché par pression en baisse, par débit en hausse, etc.
3. Fournir les prévisions des fenêtres favorables.

### 4.9 File de rattrapage

```sql
CREATE TABLE jobs (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('wx','hydro','water_temp','geo_refine','session_effort')),
  ref_id TEXT NOT NULL,                -- conditions.id ou sessions.id
  attempts INTEGER NOT NULL DEFAULT 0,
  next_at INTEGER NOT NULL,
  last_error TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_jobs_next ON jobs(next_at);
```

### 4.10 Relations (résumé)

```
trips 1─* sessions 1─* events 1─0..1 catches
              │  │        │  └─ lure_id → lures, rig_id → rigs, species_id → species
              │  │        └─ conditions_id → conditions
              │  ├─* lure_changes → lures
              │  └─* track_points
              └─ spot_id → spots 1─* spot_rules ; spots → stations (épinglées)
photos (owner_type, owner_id) → catches | spots | lures | sessions
```

---

## 5. Flux clés

### 5.1 Prise en 1 tap (cible : < 300 ms perçus)

1. Tap sur PRISE → `Haptics.notificationAsync(Success)`.
2. Lecture de `Location.getLastKnownPositionAsync()`, qui répond instantanément. Une seule transaction SQLite écrit `events` + `catches` + `conditions` (statuts `pending`) + l'astro calculé sur place.
3. Un toast en bas affiche « Brochet · Shad 12 cm · 14:32 » avec deux boutons, **[Compléter]** et **[Annuler]** (8 s). L'annulation protège des taps accidentels avec des gants.
4. En arrière-plan :
   - `getCurrentPositionAsync(Balanced)`, puis mise à jour de lat/lon et de `loc_status = 'precise'` ;
   - rattachement au spot le plus proche, dans son rayon ;
   - jobs `wx`, `hydro` et `water_temp`, exécutés tout de suite s'il y a du réseau.
5. **Hors session** : la prise crée automatiquement une « session éclair » (`is_quick=1`), close après 2 h sans activité. C'est indispensable pour calculer un rendement, à valider (Q2).

Valeurs par défaut :
- **espèce** = espèce visée de la session, sinon dernière espèce prise ;
- **leurre** = dernier `lure_changes` de la session, sinon dernier leurre utilisé.

### 5.2 Rattrapage des conditions

| Âge de l'événement | Météo | Rivière |
|---|---|---|
| < 30 min | `om_forecast` → `live` | `hubeau_tr` (observations temps réel) → `live` |
| 30 min – ~3 mois | `om_historical_forecast` (`start_date`/`end_date`) → `backfilled` | `hubeau_tr` tant que l'historique existe (environ 1 mois), sinon `hubeau_elab` (débit moyen journalier, sans hauteur) → `backfilled` |
| > 3 mois | `om_archive` (ERA5, ~5 j de délai) → `backfilled` | `hubeau_elab` → `backfilled` (tendance journalière seulement) |

Déclencheurs : démarrage de l'appli, passage au premier plan, retour du réseau (NetInfo). En cas d'échec, backoff exponentiel (1 min → 6 h). Après 10 échecs ou une absence certaine de données → `unavailable`.

**Température de l'eau** : l'API Hub'Eau « Température des cours d'eau » existe, mais ses stations sont rares et leurs données arrivent souvent **avec des semaines de retard**. Donc, au moment de la prise, le statut vaut `pending` ou `manual` (un stepper 0,5 °C dans le complément). L'appli retente ensuite pendant 60 jours.

### 5.3 Calculs du domaine (testés)

- **Tendance de pression** : Δ entre t et t−3 h, et entre t et t−12 h, sur la série horaire `pressure_msl`. Seuils par défaut : 3 h : |Δ| < 1,0 hPa = stable ; 12 h : |Δ| < 2,0 hPa = stable. Ils sont réglables et documentés.
- **Tendance de rivière sur 24 h** : débit en variation relative (|Δ| < 10 % = stable), hauteur en variation absolue (|Δ| < 3 cm = stable). On prend la mesure la plus proche de t−24 h, avec une tolérance de ±2 h.
- **Luminosité** : nuit / aube / jour / crépuscule, à partir de la hauteur du soleil. Aube et crépuscule couvrent le soleil entre −6° et +6° (du crépuscule civil jusqu'à la « golden hour »).
- **Solunaire**, fidèle à la méthode de Knight :
  - périodes **majeures** = transit supérieur et transit inférieur de la lune, ±60 min. Les transits se trouvent en cherchant le maximum et le minimum de la hauteur de la lune, échantillonnée toutes les 5 min, puis affinée ;
  - périodes **mineures** = lever et coucher de la lune, ±30 min.
  - Aucune vertu n'est présumée : le solunaire n'est qu'**une variable de plus**, testée sur tes données, comme la phase de lune.

### 5.4 Analyse et fenêtres favorables

**Rendement par condition**
- **Effort** = heures de session passées dans chaque catégorie, calculées heure par heure à partir de `weather_hours`, `hydro_obs` et de l'astro.
- **Rendement** = prises ÷ heures.
- On affiche toujours `n prises / h heures`.

**Score d'une heure à venir, pour un spot et une espèce**
1. Prérequis : ≥ 20 prises de l'espèce avec leurs conditions. Sinon, rien ne s'affiche, seulement le message « encore N prises avant d'avoir des fenêtres fiables ».
2. Pour chaque dimension (tendance de pression sur 12 h, tendance du débit, luminosité, classe de vent, solunaire, classe de lune, saison), calculer un **lift lissé**. On compare le rendement dans la catégorie au rendement global, en tirant les petits échantillons vers 1 (lissage bayésien, avec un pseudo-effort de 5 h).
3. Ne garder que les dimensions dont la catégorie a ≥ 5 prises et ≥ 5 h d'effort, et dont le lift s'écarte de 1 d'au moins ±25 %.
4. Score = produit des lifts retenus (au maximum 3, les plus forts), affiché sur une échelle de 0 à 10 et **plafonné** pour ne jamais promettre l'impossible.
5. L'explication est générée directement à partir des chiffres. Par exemple :
   - « Pression en baisse sur 12 h : 1,9× ton rendement habituel (14 prises en 11 h) » ;
   - « Débit stable : 7 de tes 9 plus gros brochets ».
6. Mention permanente : « corrélations sur tes données, pas des causes ».

---

## 6. Écrans (wireframes texte)

Les actions principales sont toujours en bas de l'écran. La barre d'onglets compte 5 entrées : **Accueil · Carnet · Carte · Stats · Plus**.

### 6.1 Accueil (sans session)
```
┌──────────────────────────────┐
│ Mar 2 déc · 14:32   ☀/🌙/🔴  │ ← bascule de thème
│ Spot proche : Mayenne-Laval  │
│ 1018 hPa ↘  Vent 12 SO  9°C  │ ← dernière météo (pastille source)
│ Débit 42 m³/s → (Laval 1,2km)│
│ ─────────────────────────────│
│ Leurre : Shad 12 cm perch ▸  │
│ Espèce : Brochet ▸           │
│                              │
│ ┌──────────────────────────┐ │
│ │                          │ │
│ │         PRISE            │ │ ← ~40 % de l'écran
│ │                          │ │
│ └──────────────────────────┘ │
│ [ Touche ][ Suivi ][Décroché]│ ← 64 pt
│ [   ▶ DÉMARRER UNE SESSION  ]│
├──────────────────────────────┤
│ Accueil Carnet Carte Stats + │
└──────────────────────────────┘
```

### 6.2 Démarrer une session
```
 Spot : [Proche: Mayenne-Laval ✓] [Autre…] [Nouveau ici]
 Technique : [Bord] [Wading] [Float tube] [Bateau]   ← chips 56 pt
 Espèce visée : [Brochet] [Truite] [Perche] [Sandre] [+]
 Avec : [Paul] [Léa] [+]
 Montage : [Verticale FT ▾]   Trace GPS : [ off | ON ]
 Leurre de départ : (grille photos du sac)
 ──────────────
 [          ▶ C'EST PARTI          ]
```

### 6.3 Session en cours (plein écran, sans onglets)
```
┌──────────────────────────────┐
│ ⏱ 2:14   🐟 3   ⚡ 5   👀 2  │
│ Float tube · Lac de Haute-Mayenne
│ 1016 ↘ · 8 km/h O · 🌒 · mineure 15:10
│──────────────────────────────│
│ [photo] Shad 12 cm perch     │
│         depuis 0:42   ⇄      │ ← 1er tap : ouvre le sac
│──────────────────────────────│
│ ┌──────────────────────────┐ │
│ │          PRISE           │ │
│ └──────────────────────────┘ │
│ [ Touche ][ Suivi ][Décroché]│
│ [ ■ Fin ]           [ ⋯ ]    │ ← fin = appui long 1 s
└──────────────────────────────┘
```
Changement de leurre en 2 taps :
1. tap sur ⇄ : une grille 3 colonnes de grandes vignettes du sac s'ouvre, les derniers leurres utilisés en premier ;
2. tap sur la vignette : un changement est enregistré, avec retour haptique.

### 6.4 Compléter une prise (modale, tout en boutons)
```
 Brochet ▾  (chips espèces favorites)
 Taille : [−1] [ 78 cm ] [+1]   ← règle : glisser = ±1 cm, chips 50/60/70/80/90
 Poids :  [ — ] (optionnel, stepper 100 g)
 [📷 Photo]  [Relâché ✓ | Gardé]
 Profondeur : [−] 4,5 m [+]   Colonne : [Posé] [Pleine eau] [Surface]
 Leurre : Shad 12 cm ▸   Montage : Verticale FT ▸
 Eau : 11,5 °C ✎ (manuel) · Météo ◐ après coup · Rivière ● live
 Notes : [🎤 dictée clavier]
 ──────────────
 [ Supprimer ]            [ ✓ OK ]
```

### 6.5 Bilan de session
```
 Durée 4:12 · 6 prises · 1,4 prise/h · 9 touches · 3 suivis · 2 décrochés
 Par leurre :
   Shad 12 perch    1:50  ████  4 🐟 (2,2/h)
   Jerk 11 SP       1:22  ██    1 🐟
   Cuillère n°3     1:00        1 🐟
 Conditions début → fin : 1019→1015 hPa ↘ · débit 40→43 ↗ · aube→jour
 [Carte de la trace]  [Associer à un voyage]  [Partager le bilan]
```

### 6.6 Carnet
Une liste par jour, avec un filtre `[Tout] [À compléter •3] [Sessions] [Records]`. Chaque ligne affiche une vignette, l'espèce, la taille, le leurre, l'heure et les pastilles de provenance.

### 6.7 Carte
Apple Plans affiche les spots (épingles) et les prises (points colorés par espèce), avec un filtre par espèce. Un appui long ajoute un spot à l'endroit pressé. La trace de session apparaît sous forme de polyligne.

### 6.8 Stats
```
 Filtres (chips) : Brochet · Tous spots · 12 mois · Toutes techniques · ≥ 80 cm
 [Rendement] [Leurres] [Conditions] [Records] [Fenêtres]
 Conditions → barres horizontales en prises/h, avec n/heures :
   Pression 12 h : ↘ ██████ 1,9/h (14/7,4 h)  → ████ 1,1/h  ↗ █ 0,4/h
   Luminosité, Heure, Mois, Lune, Vent, Débit, Tendance débit, Solunaire
```

### 6.9 Fenêtres favorables (par spot)
Une frise horaire sur 7 jours, avec un score de 0 à 10. Un tap sur une heure affiche les 2 ou 3 raisons chiffrées. En dessous de 20 prises de l'espèce, seul le message de prérequis s'affiche.

### 6.10 Plus
Leurres (avec la vue « Sac du jour »), Montages, Spots, Voyages, Sauvegarde, Réglages (thème, seuils de tendance, unités, espèce par défaut).

### 6.11 Carte Instagram 4:5
Format 1080×1350 : la photo plein cadre, un dégradé en bas, l'espèce en grand, la taille, le leurre et la date (sans lieu). Trois styles au choix, puis Partager. L'EXIF est supprimé et le spot n'est jamais affiché.

### Thèmes
- **Sombre** (par défaut) : fond #0B0F14, texte #E8EEF4, accent vert d'eau.
- **Plein soleil** : fond blanc, texte noir pur, bordures épaisses, contrastes ≥ 7:1 (AAA), polices +15 %.
- **Nuit rouge** : fond noir pur, tout en rouge #FF2A2A à des opacités variées, aucune autre couleur, photos atténuées. Astuce complémentaire : le filtre de couleur rouge iOS (Accessibilité), réglé sur un triple-clic.

---

## 7. Étapes de construction

| # | Étape | Testable dans Expo Go |
|---|---|---|
| 1 | Squelette, thèmes, DB + migrations, **prise rapide** + complément + touche/suivi/décroché, Carnet, **export JSON minimal** (filet de sécurité) | ✅ |
| 2 | Sessions : démarrage, chrono, compteurs, leurre actif + historique, trace au premier plan, bilan | ✅ |
| 3 | Conditions : astro/solunaire, Open-Meteo, Hub'Eau, file de rattrapage, pastilles de provenance + tests | ✅ |
| 4 | Boîte à leurres, sac du jour, montages | ✅ |
| 5 | Spots, réglementation, carte, rattachement auto, station épinglée | ✅ |
| 6 | Stats, effort, records, fenêtres favorables + tests | ✅ |
| 7 | Carte Instagram, EXIF, sauvegarde complète JSON + CSV + import, voyages | ✅ |

L'export JSON arrive dès l'étape 1, et ce n'est pas un détail. Les données saisies dans Expo Go vivent **dans le bac à sable d'Expo Go**. Quand tu passeras à l'appli installée pour de bon, ce sera une autre appli, avec un autre stockage. Il faudra donc exporter puis réimporter. Supprimer Expo Go = perdre les données.

---

## 8. V2 — prévue mais non codée

| Fonction | Dev build | Compte Apple Developer (99 €/an) | Prévu dans l'archi V1 |
|---|---|---|---|
| Cartes hors ligne (MapLibre + tuiles téléchargées) | ✅ oui | ✅ oui (sans Mac) | composant `MapView` derrière une interface `src/ui/map/` |
| Widget d'accueil (bouton PRISE, stats du jour) | ✅ | ✅ (App Groups) | SQLite dans un fichier qu'un App Group pourra partager ; actions exposées via des deep links `carnet://prise` |
| Live Activity de session (chrono, prises, leurre) | ✅ | ✅ | état de session sérialisable (`state/session.ts`) |
| Siri / bouton Action « Nouvelle prise » (App Intents) | ✅ | ✅ | même action `quickCatch()` que le bouton. **Dès la première build installée**, le bouton Action peut déjà lancer un Raccourci « Ouvrir l'URL `carnet://prise` », sans code natif. |
| Apple Watch (bouton PRISE au poignet) | ✅ + cible watchOS en Swift | ✅ | `quickCatch` isolé, synchro via WatchConnectivity |
| Sauvegarde iCloud automatique | ✅ (entitlement iCloud) | ✅ | `backup.ts` produit déjà un fichier unique et versionné. En V1, l'export manuel vers iCloud Drive passe par la feuille de partage. |
| Trace GPS écran verrouillé | ✅ | ✅ | `services/location.ts` prévu avec le mode `foreground` / `background` |

Sans Mac, toutes les builds natives passent par **EAS Build** (cloud), qui nécessite le compte Apple Developer payant pour installer sur un iPhone.

---

## 9. Installation définitive (aperçu, détaillé à la fin)

1. **Phase Expo Go** (0 €) : l'appli tourne dans Expo Go, à condition que ton ordinateur lance `npx expo start`. Pratique pour tester, mais pas pour un usage autonome au bord de l'eau.
2. **Appli installée** : compte Apple Developer (99 €/an) + EAS Build (offre gratuite suffisante) + **TestFlight** (une build expire au bout de 90 jours, il suffit d'en refaire une). Pas de Mac nécessaire.
3. Les mises à jour JS se font ensuite avec EAS Update (gratuit à ton échelle), sans reconstruire.
