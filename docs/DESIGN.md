# Roamify System Architecture & Design Specification

**Document Version:** 1.0.0  
**Status:** Living Design Specification  
**Project:** Roamify - Personal Travel Memory Vault & Keepsake  
**Repository:** [gitApurv/Roamify](https://github.com/gitApurv/Roamify)

---

## 1. Executive Summary & Intent

Traditional travel documentation platforms (lengthy travel blogs, uncurated cloud photo dumps, or public social feeds) fail to capture the spatial, temporal, and emotional intimacy of real-world journeys. Social platforms incentivize broadcasting for audience validation rather than personal recollection and nostalgic reflection.

**Roamify** is an interactive full-stack web application designed as an intimate personal memory vault and digital travel keepsake. The world map is the primary canvas: users record their memories geographically by double-tapping anywhere on the globe, attach photos and rich journal stories, and visually relive their journeys through animated cinematic playback. While each user enjoys a dedicated, isolated private vault (multi-user platform), the product's soul remains personal reflection and nostalgic recall.

### 1.1 Core Goals

- **Multi-Tenant Private Vaults:** Users authenticate through Supabase Auth (JWT) with strict tenant isolation—all queries, mutations, and storage objects are strictly partitioned by authenticated user ID.
- **Double-Tap Spatial Pinning:** Users double-tap or double-click anywhere on the world map to drop a pin and open a memory entry dialog with latitude and longitude pre-filled.
- **Dual Memory Modes (Standalone vs. Journey-Attached):** Users choose whether a memory is a standalone milestone (a spontaneous spot or landmark) or attached to an ordered journey linking stops with route curves.
- **Rich Memory Nodes:** Each pin captures a memorable title, location name (auto-resolved via OpenStreetMap Nominatim reverse-geocoding), date & timestamp, personal journal narrative, photo attachments, and transport mode from the previous stop.
- **Supabase Media Pipeline:** Photos stream through the Spring Boot backend into user-isolated Supabase Storage buckets (`{userId}/{memoryId}/{filename}`), extracting EXIF GPS coordinates and timestamps before persisting public CDN URLs.
- **Cinematic "Relive" Journey Tour:** Theatrical playback mode for trips that automatically pans, zooms, and pitches the map camera along the route from stop to stop, displaying photos and narrative text in a floating glassmorphic story card.
- **Interactive Timeline Scrubber:** Scrubbing controls in Relive mode allowing users to jump instantaneously to any milestone or stop.
- **Visited Countries Scratch Map Glow:** Dynamic polygon overlays highlighting visited countries on the global canvas with an ambient glow.
- **Current Location & Quick Capture Beacon:** Geolocation button centering the map on the user's real-time GPS coordinates with a pulsing radar beacon for quick memory capture.
- **Traveler Footprint HUD & Unit Toggle:** Displays personal exploration metrics (distinct countries visited count, total distance traveled, total memories pinned) dynamically toggling between kilometers and miles.
- **Zero Data Lock-in Vault Export:** 1-click client-side JSON export compiling the user's entire vault (profile, trips, memories, coordinates, stories, media URLs) into a portable JSON file.
- **100% Free Ecosystem:** Built entirely on open-source libraries and generous zero-cost tiers requiring no paid map or storage subscriptions.

### 1.2 Non-Goals & Anti-Goals

- **No Social Feeds & Discovery Algorithms:** No public timelines, follower graphs, influencer discovery, likes, or public comments.
- **No Commercial Monetization:** No paywalls, subscription tiers, or ad placements.
- **No Background Live GPS Tracking:** Not a background fitness or mileage tracker; designed for reflective milestone recording and visual storytelling.
- **No Proprietary Paid Map/Storage APIs:** No Google Maps Platform, Mapbox billing tokens, or AWS S3 dependencies.
- **No Text-Heavy Bloat:** The map canvas remains the focal experience; modal dialogs and story cards are unobtrusive and dismissible.

---

## 2. System Architecture

Roamify uses a modern decoupled client-server architecture combining a React 18 single-page application (SPA), a Spring Boot 3.3.5 REST API gateway, and Supabase cloud infrastructure for managed PostgreSQL, Object Storage, and JWT Authentication.

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                           Client Tier: React 18 SPA (Vite)                      │
│                                                                                 │
│  ┌───────────────────────┐  ┌───────────────────────┐  ┌─────────────────────┐  │
│  │   MapLibre GL Canvas  │  │   Memory Modals &     │  │   Relive Player     │  │
│  │ - CartoDB Voyager     │  │   Inspection Cards    │  │ - Dynamic Camera    │  │
│  │ - Turf.js Great-Circle│  │ - Nominatim Geocoding │  │ - Timeline Scrubber │  │
│  │ - Scratch Country Glow│  │ - Image Blob Previews │  │ - Speed (0.5x - 2x) │  │
│  │ - Radar GPS Beacon    │  │ - Standalone / Trip   │  │ - Story Cards       │  │
│  └───────────────────────┘  └───────────────────────┘  └─────────────────────┘  │
│                                      │                                          │
│                                      │ Bearer JWT / JSON & Multipart HTTP       │
└──────────────────────────────────────┼──────────────────────────────────────────┘
                                       │
┌──────────────────────────────────────▼──────────────────────────────────────────┐
│                    API Gateway: Spring Boot 3.3.5 (Java 21)                     │
│                                                                                 │
│  ┌───────────────────────────────────────────────────────────────────────────┐  │
│  │ Security Filter Chain & Stateless OAuth2 Resource Server                  │  │
│  │ - Supabase JWT Verification (Dual Mode: HMAC-SHA256 Secret & JWKS ES256) │  │
│  │ - UserContext ThreadLocal Resolver (extracts 'sub' claim)                 │  │
│  │ - CORS Policy (localhost / production domains)                            │  │
│  └───────────────────────────────────────────────────────────────────────────┘  │
│                                      │                                          │
│  ┌───────────────────────┐  ┌────────┴──────────────┐  ┌─────────────────────┐  │
│  │  Domain Controllers   │  │    Business Services  │  │   Media Pipeline    │  │
│  │ - UserProfile         │  │ - UserProfileService  │  │ - ExifExtraction    │  │
│  │ - TripController      │  │ - TripService         │  │ - SupabaseStorage   │  │
│  │ - MemoryController    │  │ - MemoryService       │  │   Client (HTTP)     │  │
│  │ - StatsController     │  │ - StatsService        │  │                     │  │
│  └───────────────────────┘  └───────────────────────┘  └─────────────────────┘  │
│                                      │                                          │
│  ┌───────────────────────────────────▼───────────────────────────────────────┐  │
│  │ Persistence Layer: Spring Data JPA + Hibernate ORM 6.5                    │  │
│  │ - Flyway Schema Migrations (V1, V2)                                       │  │
│  │ - Strict tenant filtering on all queries (`user_id = :userId`)            │  │
│  └───────────────────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────┬──────────────────────────────────────────┘
                                       │
                                       │ JDBC (SSL) / HTTPS REST
┌──────────────────────────────────────▼──────────────────────────────────────────┐
│                         Supabase Cloud Infrastructure                           │
│                                                                                 │
│  ┌───────────────────────┐  ┌───────────────────────┐  ┌─────────────────────┐  │
│  │ Managed PostgreSQL    │  │ Supabase Auth (GoTrue)│  │ Supabase Storage    │  │
│  │ - user_profiles       │  │ - User registration   │  │ - Bucket: 'photos'  │  │
│  │ - trips               │  │ - Session tokens      │  │ - User-scoped paths │  │
│  │ - memories            │  │ - RS256/ES256 JWKS    │  │ - Public CDN URLs   │  │
│  │ - memory_photos       │  │                       │  │                     │  │
│  └───────────────────────┘  └───────────────────────┘  └─────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Security & Multi-Tenant Model

### 3.1 Authentication & JWT Lifecycle

1. **Client-Side Auth:** The frontend authenticates directly against Supabase Auth (`@supabase/supabase-js`) via email/password sign-up and sign-in.
2. **Token Passing:** Upon successful authentication, the Supabase client returns an access token (JWT). The frontend sets this token in the `apiClient` singleton and attaches it as `Authorization: Bearer <token>` on every backend HTTP request.
3. **Dual-Mode JWT Verification:** The Spring Boot backend acts as a stateless OAuth2 Resource Server. It supports two validation mechanisms:
   - **Asymmetric JWKS (Production):** Discovers public keys via `SUPABASE_JWK_SET_URI` or `<SUPABASE_URL>/auth/v1/.well-known/jwks.json`, validating tokens signed with `ES256` or `RS256` without sharing private secrets.
   - **Symmetric Secret (Development / Fallback):** Validates tokens against `SUPABASE_JWT_SECRET` using `HmacSHA256`.
4. **Tenant Context Extraction:** A custom `UserContext` helper reads the Spring Security `Jwt` principal and extracts the `sub` claim as a `UUID`.
5. **Strict Isolation:** All service operations filter by `userId`. Unauthenticated requests or requests with invalid tokens receive `401 Unauthorized`. Users can never query, mutate, or delete records belonging to other users.

```
Client (Axios / Fetch)
   │
   │ Authorization: Bearer <token>
   ▼
SecurityFilterChain (Stateless)
   │
   ├─► JwtDecoder (JWKS ES256 / HMAC-SHA256)
   │     ├─ Valid? Continue
   │     └─ Invalid/Expired? Return HTTP 401
   │
   ▼
UserContext.getCurrentUserId() -> UUID
   │
   ▼
Service Layer: repository.findByUserId(userId) -> Scoped Records Only
```

---

## 4. Database Schema & Data Models

Database schema evolution is managed via Flyway migrations located in `backend/src/main/resources/db/migration/`.

### 4.1 Entity Relationship Diagram

```mermaid
erDiagram
    USER_PROFILES {
        uuid id PK
        varchar display_name
        text bio
        varchar home_country
        varchar home_city
        varchar preferred_unit
        text avatar_url
        timestamptz created_at
        timestamptz updated_at
    }

    TRIPS {
        uuid id PK
        uuid user_id
        varchar title
        text description
        date start_date
        date end_date
        text cover_image_url
        timestamptz created_at
    }

    MEMORIES {
        uuid id PK
        uuid user_id
        uuid trip_id FK
        varchar title
        text story
        timestamptz visited_at
        float8 latitude
        float8 longitude
        varchar location_name
        varchar country
        varchar transport_mode
        int sequence_order
        timestamptz created_at
    }

    MEMORY_PHOTOS {
        uuid id PK
        uuid memory_id FK
        text storage_path
        text public_url
        text caption
        timestamptz created_at
    }

    USER_PROFILES ||--o{ TRIPS : "owns"
    TRIPS ||--o{ MEMORIES : "contains (optional)"
    MEMORIES ||--o{ MEMORY_PHOTOS : "has"
```

### 4.2 SQL Migration Definitions

#### `V1__init_schema.sql` (Trips, Memories, Photos)

```sql
-- Trips table
CREATE TABLE IF NOT EXISTS trips (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    start_date DATE,
    end_date DATE,
    cover_image_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Memories (pins) table
CREATE TABLE IF NOT EXISTS memories (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL,
    trip_id UUID REFERENCES trips(id) ON DELETE SET NULL,
    title VARCHAR(255) NOT NULL,
    story TEXT,
    visited_at TIMESTAMP WITH TIME ZONE NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    location_name VARCHAR(255),
    country VARCHAR(100),
    transport_mode VARCHAR(50),
    sequence_order INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Photos / media attachments table
CREATE TABLE IF NOT EXISTS memory_photos (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    memory_id UUID REFERENCES memories(id) ON DELETE CASCADE,
    storage_path TEXT NOT NULL,
    public_url TEXT NOT NULL,
    caption TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance and tenant isolation
CREATE INDEX IF NOT EXISTS idx_trips_user_id ON trips(user_id);
CREATE INDEX IF NOT EXISTS idx_memories_user_id ON memories(user_id);
CREATE INDEX IF NOT EXISTS idx_memories_trip_id ON memories(trip_id);
CREATE INDEX IF NOT EXISTS idx_memory_photos_memory_id ON memory_photos(memory_id);
```

#### `V2__user_profiles.sql` (User Preferences & Profile)

```sql
CREATE TABLE IF NOT EXISTS user_profiles (
    id UUID PRIMARY KEY, -- Matches Supabase auth.users UUID
    display_name VARCHAR(100),
    bio TEXT,
    home_country VARCHAR(100),
    home_city VARCHAR(100),
    preferred_unit VARCHAR(10) DEFAULT 'KM',
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### 4.3 Data Model Design Principles

- **No Lombok Annotation Processing:** To guarantee future Java compatibility (Java 21/25), entities use explicit handwritten standard constructors, accessors, mutators, and builders.
- **Immutable DTO Records:** All request and response models are modeled using Java `record` types (`TripRequest`, `TripResponse`, `CreateMemoryRequest`, `MemoryResponse`, `UpdateMemoryRequest`, `UserProfileResponse`, `FootprintStatsResponse`).
- **Referential Integrity with Cascades:**
  - Deleting a `Trip` sets `trip_id = NULL` on associated memories, safely preserving user memories as standalone pins rather than dropping them.
  - Deleting a `Memory` triggers `ON DELETE CASCADE` on `memory_photos`, followed by backend asynchronous photo deletion from Supabase Storage.

---

## 5. REST API Specification

All protected endpoints require an `Authorization: Bearer <JWT>` header. Requests without valid authorization return HTTP 401.

### 5.1 Health API

#### `GET /api/health`
- **Auth:** Public
- **Response:** `200 OK`
  ```json
  { "status": "UP" }
  ```

---

### 5.2 User Profile API

#### `GET /api/users/profile`
- **Auth:** Required
- **Behavior:** Returns current user profile. If this is the user's first visit, automatically provisions a default profile with `preferredUnit: "KM"`.
- **Response:** `200 OK`
  ```json
  {
    "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
    "displayName": "Alex Traveler",
    "bio": "Exploring the world one pin at a time.",
    "homeCountry": "Canada",
    "homeCity": "Vancouver",
    "preferredUnit": "KM",
    "avatarUrl": "https://xyzcompany.supabase.co/storage/v1/object/public/photos/avatars/alex.jpg",
    "createdAt": "2026-11-07T12:00:00Z",
    "updatedAt": "2026-11-07T12:00:00Z"
  }
  ```

#### `PUT /api/users/profile`
- **Auth:** Required
- **Request Body:**
  ```json
  {
    "displayName": "Alex Traveler",
    "bio": "Updated travel bio",
    "homeCountry": "Canada",
    "homeCity": "Montreal",
    "preferredUnit": "MILES",
    "avatarUrl": null
  }
  ```
- **Response:** `200 OK` (returns updated `UserProfileResponse`)

---

### 5.3 Trip Management API

#### `GET /api/trips`
- **Auth:** Required
- **Response:** `200 OK`
  ```json
  [
    {
      "id": "8a1b2c3d-4e5f-6a7b-8c9d-0e1f2a3b4c5d",
      "title": "Grand Alpine Tour",
      "description": "Road trip through the Swiss and Italian Alps",
      "startDate": "2025-06-01",
      "endDate": "2025-06-15",
      "coverImageUrl": null,
      "createdAt": "2026-11-07T14:20:00Z"
    }
  ]
  ```

#### `POST /api/trips`
- **Auth:** Required
- **Request Body:**
  ```json
  {
    "title": "Japan Cherry Blossom Journey",
    "description": "Tokyo, Kyoto, and Osaka in spring",
    "startDate": "2025-04-01",
    "endDate": "2025-04-15",
    "coverImageUrl": null
  }
  ```
- **Validation:** `title` must not be blank.
- **Response:** `201 Created` with `Location: /api/trips/{id}` header and created `TripResponse`.

#### `GET /api/trips/{id}`
- **Auth:** Required
- **Response:** `200 OK` with `TripResponse` or `404 Not Found` if trip does not exist or belongs to another user.

#### `DELETE /api/trips/{id}`
- **Auth:** Required
- **Behavior:** Deletes the trip. Associated memories are preserved with `trip_id = NULL`.
- **Response:** `204 No Content` or `404 Not Found`.

---

### 5.4 Memory Management API

#### `GET /api/memories`
- **Auth:** Required
- **Query Parameters:**
  - `tripId` (UUID, optional): Filter memories belonging to a specific trip.
  - `standalone` (Boolean, optional): If `true`, returns only standalone memories (`tripId IS NULL`).
- **Response:** `200 OK` (ordered by `visitedAt ASC, sequenceOrder ASC`)
  ```json
  [
    {
      "id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
      "userId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
      "tripId": "8a1b2c3d-4e5f-6a7b-8c9d-0e1f2a3b4c5d",
      "title": "Sunrise at Duomo",
      "story": "The morning mist cleared just as church bells started chiming.",
      "visitedAt": "2025-06-03T06:30:00Z",
      "latitude": 43.7731,
      "longitude": 11.2560,
      "locationName": "Florence, Italy",
      "country": "Italy",
      "transportMode": "TRAIN",
      "sequenceOrder": 1,
      "photos": [
        {
          "id": "11111111-2222-3333-4444-555555555555",
          "storagePath": "3fa85f64-5717-4562-b3fc-2c963f66afa6/f47ac10b-58cc-4372-a567-0e02b2c3d479/duomo.jpg",
          "publicUrl": "https://xyzcompany.supabase.co/storage/v1/object/public/photos/3fa.../duomo.jpg",
          "caption": "Duomo facade",
          "createdAt": "2026-11-07T14:30:00Z"
        }
      ],
      "createdAt": "2026-11-07T14:30:00Z"
    }
  ]
  ```

#### `POST /api/memories`
- **Auth:** Required
- **Content-Type:** `multipart/form-data`
- **Parameters / Form Fields:**
  - `title` (String, required): Highlight title.
  - `latitude` (Double, required): Coordinate within range $[-90.0, 90.0]$.
  - `longitude` (Double, required): Coordinate within range $[-180.0, 180.0]$.
  - `visitedAt` (ISO-8601 Timestamp, required): Visited time.
  - `tripId` (UUID, optional): Trip association (null for standalone).
  - `locationName` (String, optional): City/Region name.
  - `country` (String, optional): Country name.
  - `transportMode` (String, optional): `FLIGHT`, `TRAIN`, `CAR`, `BOAT`, `HIKE`, `WALK`, or `OTHER`.
  - `sequenceOrder` (Integer, optional, default: 0): Order within journey.
  - `story` (String, optional): Journal narrative.
  - `photo` (File, optional): Multipart photo attachment (JPEG, PNG, WebP).
- **Behavior:**
  1. Validates coordinate boundaries and non-blank title.
  2. Extracts EXIF GPS tags & capture timestamp if present in uploaded photo.
  3. Uploads file to Supabase Storage at `{userId}/{memoryId}/{sanitized-filename}`.
  4. Saves `Memory` and `MemoryPhoto` entities.
- **Response:** `201 Created` with created `MemoryResponse` or `400 Bad Request` if invalid.

#### `GET /api/memories/{id}`
- **Auth:** Required
- **Response:** `200 OK` with `MemoryResponse` or `404 Not Found`.

#### `PUT /api/memories/{id}`
- **Auth:** Required
- **Content-Type:** `application/json`
- **Request Body:**
  ```json
  {
    "title": "Sunset over Piazzale Michelangelo",
    "story": "Updated personal reflections on the sunset view.",
    "locationName": "Florence, Italy",
    "country": "Italy",
    "transportMode": "WALK",
    "sequenceOrder": 2
  }
  ```
- **Response:** `200 OK` with updated `MemoryResponse` or `404 Not Found`.

#### `DELETE /api/memories/{id}`
- **Auth:** Required
- **Behavior:** Deletes memory and photos from database, and purges photo files from Supabase Storage bucket.
- **Response:** `204 No Content` or `404 Not Found`.

---

### 5.5 Travel Footprint & Exploration Stats API

#### `GET /api/stats/footprint`
- **Auth:** Required
- **Behavior:** Computes metrics across user's complete memory history:
  - Aggregates unique non-empty countries visited.
  - Calculates cumulative travel distance (in kilometers and miles) using the Haversine great-circle formula across chronologically ordered stops within each trip.
- **Response:** `200 OK`
  ```json
  {
    "totalMemories": 18,
    "countriesCount": 4,
    "countries": ["Italy", "France", "Switzerland", "Japan"],
    "totalDistanceKm": 11425.8,
    "totalDistanceMiles": 7100.2,
    "totalTrips": 2
  }
  ```

---

## 6. Frontend Architecture & User Experience

The frontend is built with React 18, TypeScript 5, Vite, and Tailwind CSS. The interface adopts a modern glassmorphic travel design with clean slate and sky accents, high-contrast markers, and fluid animations.

### 6.1 Component Hierarchy

```
App.tsx (Root Context & State Coordinator)
 ├── Navbar (Trip Switcher, Vault Exporter, Profile Trigger, Auth Button)
 ├── FootprintHUD (Visited Countries, Total Distance, Memories Count)
 ├── WorldMap (MapLibre GL Container)
 │    ├── Location Radar Beacon (Current GPS Position)
 │    ├── Markers (Custom Map Pins with Transport Badges & Stop Sequence Numbers)
 │    ├── Route Polylines (Turf.js Geodesic Curved Lines)
 │    └── Visited Countries Layer (GeoJSON Scratch Glow Fill)
 ├── CaptureMemoryModal (Double-Tap Dialog with Nominatim & Photo Preview)
 ├── MemoryInspectionCard (Marker Click Inspector with Edit / Delete Actions)
 ├── EditMemoryModal (In-Place Memory Updating)
 ├── CreateTripModal (New Journey Creation Dialog)
 ├── ProfileSettingsModal (Display Name, Bio, Home Location, KM/MILES Toggle)
 ├── AuthModal (Supabase Sign-In / Sign-Up Dialog)
 └── RelivePlayer (Cinematic Camera Controller, Timeline Scrubber, StoryCard)
```

### 6.2 Key Features & UI Modules

#### 1. Interactive World Map Canvas (`WorldMap.tsx`)
- Rendered using **MapLibre GL JS** with the free, open **CartoDB Voyager** vector tile style (`https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json`).
- Configured with multi-touch zoom, smooth inertia panning, and antimeridian coordinate wrapping so markers and curves render seamlessly across the Pacific dateline.

#### 2. Double-Tap Memory Pinning & Reverse-Geocoding
- Double-clicking or touch double-tapping the map captures `[lng, lat]`.
- Asynchronously queries the **OpenStreetMap Nominatim** reverse-geocoding API (`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat={lat}&lon={lon}`).
- Auto-extracts city, town, or administrative area and country name to pre-fill the location fields.
- **Resilience:** If Nominatim times out or encounters network limits, the dialog falls back cleanly to manual location input without impeding memory creation.

#### 3. Standalone vs. Journey-Attached Memory Association
- Within the capture modal, travelers toggle between:
  - **Standalone Memory:** An independent milestone pinned directly on the global explorer map.
  - **Attached to Trip:** Linked to an existing journey (or newly created one), assigning sequential ordering and transport mode from the prior stop.

#### 4. Geodesic Great-Circle Route Lines (`routeService.ts`)
- Instead of straight Euclidean lines (which distort severely on Mercator projections) or paid external routing APIs, stops within a trip are linked using **geodesic great-circle curves** generated client-side via Turf.js (`@turf/great-circle`).
- Renders as high-contrast dashed polylines with an ambient translucent casing, creating an elegant expedition aesthetic suitable for flights, ships, trains, and overland treks.

#### 5. Visited Countries Scratch Map Overlay
- The map queries a bundled low-resolution world boundary GeoJSON dataset.
- A dynamic MapLibre expression filters country polygons against `stats.countries`.
- Visited countries are rendered with an ambient emerald/cyan luminous glow, giving travelers a satisfying visual record of their global footprint.

#### 6. Live Geolocation & Radar Beacon
- A floating glassmorphic location button queries `navigator.geolocation.getCurrentPosition`.
- Upon acquisition, the camera smoothly flies (`map.flyTo`) to the user's coordinates with a zoom level of 12.
- An animated pulsing radar beacon pinpoints the user's location; clicking the beacon opens the Capture Memory modal with real-time coordinates pre-filled.

#### 7. Cinematic "Relive Mode" & Story Card Tour (`RelivePlayer.tsx`, `StoryCard.tsx`)
- Clicking **"Relive Journey"** on any trip with multiple stops transitions the UI into a theatrical playback canvas:
  1. The camera automatically swoops (`map.flyTo`) to Stop 1 with pitch tilted to 45° and azimuth bearing aligned with the travel heading to Stop 2.
  2. A floating glassmorphic `StoryCard` appears, displaying the milestone title, timestamp, location name, photo gallery, and journal narrative.
  3. After a configurable dwell duration, the camera smoothly traverses along the geodesic polyline to subsequent stops.
  4. Playback controls include Play/Pause, Next/Previous Stop, Speed multiplier ($0.5\times, 1\times, 1.5\times, 2\times$), and a completed journey Replay button.
  5. An **Interactive Timeline Scrubber** allows the user to drag the range slider to jump instantaneously to any milestone.

#### 8. Memory Inspection, Editing, and Deletion
- Clicking any map pin opens the `MemoryInspectionCard` showing full-resolution photo carousels, transport badges, and trip details.
- Authenticated owners can click **Edit** to open `EditMemoryModal` (updating title, story, and transport mode in place) or **Delete** (with confirmation dialog, removing markers, recomputing route lines, and deleting remote photo storage).

#### 9. Dynamic Unit Conversion & Footprint HUD
- Traveler preferences in `user_profiles` specify `preferredUnit` (`KM` vs. `MILES`).
- The `FootprintHUD` dynamically converts total logged distance:
  $$\text{Miles} = \text{Kilometers} \times 0.621371$$
- Travelers can toggle their preference anytime in the Profile Settings modal, instantly refreshing HUD stats without page reloads.

#### 10. Zero Data Lock-in Vault Export (`exportService.ts`)
- In adherence to user sovereignty and digital preservation, travelers can click **"Export Vault"** in the navigation header.
- Compiles the user's complete profile, trip catalog, and memory nodes into a standards-compliant JSON file downloaded directly in-browser.

---

## 7. Media & Storage Processing Pipeline

```
User selects photo in CaptureMemoryModal
   │
   ├─► Local Object URL generated (URL.createObjectURL)
   │     └─ Instant thumbnail preview in UI
   │
   ▼ User clicks "Save Memory"
Multipart POST /api/memories (File + Metadata)
   │
   ├─► ExifExtractionService (metadata-extractor)
   │     ├─ Reads GpsDirectory (latitude, longitude)
   │     └─ Reads ExifSubIFDDirectory (original capture date)
   │
   ├─► SupabaseStorageService
   │     ├─ Sanitizes filename
   │     ├─ Generates path: {userId}/{memoryId}/{filename}
   │     └─ Streams bytes via HTTP PUT to Supabase Storage API
   │
   ├─► Persistence
   │     ├─ Saves Memory record to PostgreSQL
   │     └─ Saves MemoryPhoto record with public CDN URL
   │
   ▼ Frontend cleanup
URL.revokeObjectURL(previewUrl) prevents browser memory leaks
```

- **File Validation:** Photos are checked for allowed image formats (`image/jpeg`, `image/png`, `image/webp`) and maximum file size (10 MB).
- **Graceful EXIF Handling:** If a photo contains valid GPS tags and the user dropped the pin approximately, the extracted EXIF coordinates and capture timestamp can refine the memory record. If no EXIF data exists (e.g. stripped by messaging apps), the user's map coordinates and selected date are preserved.
- **Leak Prevention:** Client-side preview object URLs are explicitly revoked using `URL.revokeObjectURL()` during component unmount and form submission to eliminate memory leaks.

---

## 8. Resilience, Edge Cases & Error Handling

| Scenario | Potential Failure | Roamify Design Mitigation |
| :--- | :--- | :--- |
| **Unauthenticated / Expired JWT** | Stale token sent to backend | Backend rejects with HTTP 401; frontend `apiClient` intercepts error, clears session state, and prompts the user to log in. |
| **Oversized / Malformed Upload** | Uploading >10MB or non-image file | Backend validates multipart payload before calling Supabase Storage, returning a clear 400 Bad Request message without wasting storage bandwidth. |
| **Coordinate Boundary Violations** | Invalid double-tap event coordinates | Coordinates are validated on client and backend: latitude $[-90.0, 90.0]$ and longitude $[-180.0, 180.0]$. Antimeridian wrap logic normalizes longitude. |
| **Reverse-Geocoding Timeout** | Nominatim rate-limited or unreachable | Geocoding service wraps external call in an abort timeout; if it fails, falls back gracefully to `"Coordinates: (lat, lng)"` without blocking pin creation. |
| **Relive on 0 or 1 Stop Trip** | Camera flight animation crash | `RelivePlayer` gracefully detects stop count: if 1 stop, centers map and presents the single StoryCard without initiating multi-point flight loops. |
| **Trip Deletion with Memories** | Orphaned records or foreign key crash | Postgres schema enforces `ON DELETE SET NULL` on `memories.trip_id`. Trip is deleted; memories safely revert to standalone pins. |
| **Memory Deletion Storage Cleanup** | Ghost photo files in cloud bucket | Deleting a memory retrieves all associated photo storage paths and calls Supabase Storage deletion before removing the database row. |

---

## 9. Project Structure & Code Organization

### 9.1 Backend Directory Structure (`backend/src/main/java/com/roamify/`)

```
com.roamify/
├── RoamifyApplication.java           # Spring Boot application entry point
├── health/
│   └── HealthController.java         # Public readiness & health check endpoint
├── security/
│   ├── SecurityConfig.java           # Stateless OAuth2 resource server, JWKS, and CORS
│   └── UserContext.java              # ThreadLocal authenticated user UUID accessor
├── user/
│   ├── controller/UserProfileController.java
│   ├── dto/UserProfileResponse.java, UpdateProfileRequest.java
│   ├── entity/UserProfile.java
│   ├── repository/UserProfileRepository.java
│   └── service/UserProfileService.java
├── trip/
│   ├── controller/TripController.java
│   ├── dto/TripRequest.java, TripResponse.java
│   ├── entity/Trip.java
│   ├── repository/TripRepository.java
│   └── service/TripService.java
├── memory/
│   ├── controller/MemoryController.java
│   ├── dto/CreateMemoryRequest.java, UpdateMemoryRequest.java, MemoryResponse.java
│   ├── entity/Memory.java, MemoryPhoto.java
│   ├── repository/MemoryRepository.java, MemoryPhotoRepository.java
│   └── service/MemoryService.java
├── media/
│   ├── dto/ExifData.java
│   └── service/ExifExtractionService.java, SupabaseStorageService.java
└── stats/
    ├── controller/StatsController.java
    ├── dto/FootprintStatsResponse.java
    └── service/StatsService.java
```

### 9.2 Frontend Directory Structure (`frontend/src/`)

```
frontend/src/
├── App.tsx                           # Main application coordinator & state orchestrator
├── main.tsx                          # React DOM entry point
├── index.css                         # Tailwind CSS directives & global animations
├── types/
│   └── index.ts                      # Universal TypeScript interfaces
├── components/
│   ├── Auth/
│   │   └── AuthModal.tsx             # Supabase Sign-In / Sign-Up dialog
│   ├── Layout/
│   │   ├── Navbar.tsx                # App header, trip selector, export, and profile trigger
│   │   └── FootprintHUD.tsx          # Real-time traveler metrics banner (km/miles)
│   ├── Map/
│   │   ├── WorldMap.tsx              # MapLibre GL engine, geolocation beacon, polygon scratch
│   │   └── Markers.tsx               # Custom SVG stop pins & transport mode badges
│   ├── Memory/
│   │   ├── CaptureMemoryModal.tsx    # Pin creation dialog with Nominatim reverse geocoding
│   │   ├── MemoryInspectionCard.tsx  # Pinned memory details card with edit/delete triggers
│   │   └── EditMemoryModal.tsx       # In-place memory updating modal
│   ├── Profile/
│   │   └── ProfileSettingsModal.tsx  # User profile & distance unit toggle modal
│   ├── Relive/
│   │   ├── RelivePlayer.tsx          # Theatrical journey playback & timeline scrubber
│   │   └── StoryCard.tsx             # Glassmorphic narrative card for Relive mode
│   └── Trip/
│       └── CreateTripModal.tsx       # New trip creation dialog
└── services/
    ├── apiClient.ts                  # Axios REST client with bearer token interceptor
    ├── exportService.ts              # Client-side JSON data vault exporter
    ├── geocodingService.ts           # OpenStreetMap Nominatim reverse geocoder
    ├── routeService.ts               # Turf.js great-circle arc generator
    └── supabaseClient.ts             # Official Supabase JS SDK client
```

---

## 10. Verification & Code Quality Standards

Roamify maintains a unified build, formatting, and test automation suite enforced across both frontend and backend:

- **Unified Commands (Root `package.json`):**
  - `npm run test`: Executes frontend TypeScript tests via Vitest and backend Java unit/integration tests via Maven.
  - `npm run lint`: Validates frontend ESLint rules and backend Spotless formatting checks.
  - `npm run format`: Automatically formats frontend code with Prettier and Java files with Spotless (`google-java-format`).
- **Test Coverage:**
  - Backend integration tests verify security filters, JWT decoding, tenant data isolation, EXIF extraction, and controller contracts using `@SpringBootTest` and `MockMvc`.
  - Frontend tests verify component rendering, user interactions, MapLibre layer lifecycle, reverse-geocoding fallbacks, and Relive player timeline scrubbing.
