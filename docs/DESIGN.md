# Design Document: Roamify - Personal Travel Memory Vault & Keepsake

**Date:** 2026-11-06  
**Location:** `docs/DESIGN.md`

---

## 1. Intent and Why

Traditional travel documentation (lengthy blogs, scattered cloud photo folders, or social feeds) fails to preserve the spatial and emotional essence of travel. Social platforms incentivize posting for an audience rather than personal memory preservation.

**Roamify** is an interactive full-stack web application designed as an intimate personal memory vault and digital travel keepsake. The world map is the primary canvas: users record their memories geographically by double-tapping anywhere on the globe, attach photos and rich stories, and visually relive their journeys through animated cinematic playback. While each user enjoys a dedicated, isolated private vault (multi-user platform), the product's soul remains personal reflection and nostalgic recall.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals

- **Multi-User Private Vaults:** Users register and log in (Supabase Auth / JWT) to access their own private world map, trips, and memories.
- **Double-Tap Spatial Pinning:** Users double-tap/click anywhere on the world map to drop a pin and open a memory entry dialog with latitude/longitude pre-filled.
- **Flexible Memory Association:** Users explicitly choose whether an entry is a **Standalone Memory** (a spontaneous spot/milestone on their world map) or **Attached to a Trip** (which links it into an ordered journey with route lines).
- **Rich Memory Nodes:** Each pin captures key details: title, location name (auto-suggested via OpenStreetMap Nominatim reverse-geocoding), date & timestamp, detailed story/journal entry, photo attachments, and transport mode from previous stop.
- **Supabase Media Pipeline:** Photos upload through the Spring Boot backend into user-isolated Supabase Storage paths (`{userId}/{memoryId}/{filename}`), persisting public CDN URLs in Postgres.
- **"Relive" Journey Tour:** A cinematic playback mode for trips that automatically pans, zooms, and pitches the map camera along the route from stop to stop, displaying photos and narrative text in a dedicated story drawer.
- **Traveler Footprint & Stats:** Displays personal exploration metrics (countries visited count, total distance traveled, total memories pinned).
- **100% Free Ecosystem:** Built entirely on open-source libraries and generous zero-cost tiers requiring no paid subscriptions or credit card entry.

### Non-Goals

- **Social Feeds & Discovery Algorithms:** No public timeline, influencer discovery, likes, or public comment threads.
- **Commercial Monetization:** No paywalls, paid tiers, or ad placements.
- **Real-time Live GPS Tracking:** Not an active background fitness/tracker app; designed for recording and reliving memories.

### Anti-Goals

- **Paid Map & Storage APIs:** No Google Maps API, Mapbox billing, or AWS S3 dependencies.
- **Text-Heavy Bloat:** No document-style long walls of text that obscure the map canvas.
- **Data Lock-in:** Provide clean JSON data export for the user's trips and memories.

---

## 3. Technology Stack & Constraints

- **Backend:** Spring Boot (Java 17/21, Spring Data JPA, Spring Security / JWT for Supabase Auth verification).
- **Database & Cloud Storage:** Supabase (free tier: managed PostgreSQL database + 1 GB Supabase Storage bucket for photo hosting).
- **Frontend:** React + Vite + Tailwind CSS + Lucide Icons.
- **Map Engine:** MapLibre GL JS (open-source vector map engine) with free CartoDB / OpenStreetMap tile sets.
- **Geocoding:** OpenStreetMap Nominatim API (free, open source) for reverse-geocoding coordinates to city/country names.
- **Route Calculation:** Mathematical geodesic great-circle arc polylines using Turf.js (zero API calls, works across land, sea, and air).

---

## 4. Architectural Approaches

### Approaches Considered

1. **Unified Spring Boot REST API + Supabase (Postgres & Storage) + React Map SPA (Selected)**
   - *Architecture:* Spring Boot acts as the application API gateway. It validates Supabase Auth JWT tokens, connects to Supabase's PostgreSQL database via standard JDBC/JPA with strict `user_id` tenant isolation, provides clean REST endpoints for trips and memories, handles photo upload streaming to Supabase Storage, and extracts EXIF metadata. The React client uses MapLibre GL JS for interactive rendering.
   - *Trade-offs:* Clean separation of concerns, robust type safety, testable REST contracts, and completely free within Supabase's generous free tier.
   - *Decision:* **Chosen by user.**

2. **Spring Boot with Local Embedded DB + Supabase strictly for Storage**
   - *Architecture:* Spring Boot runs with local SQLite or H2, only using Supabase S3 API for photos.
   - *Trade-offs:* Lacks seamless multi-device access without manual database syncing.
   - *Decision:* Rejected.

3. **Serverless Direct-to-Supabase (No Spring Boot)**
   - *Architecture:* React frontend directly calling Supabase JS client with Row-Level Security.
   - *Trade-offs:* Violates user requirement for a Spring Boot backend server and limits server-side image processing / EXIF parsing.
   - *Decision:* Rejected.

---

## 5. Detailed Specifications & User Experience

### 5.1 Double-Tap Pin Creation Flow

1. User navigates their interactive world map (zooming, panning).
2. User **double-taps** (or double-clicks) on any spot.
3. The map captures `(latitude, longitude)` and drops a temporary animated pin.
4. The **"Capture Memory"** modal opens with:
   - **Location Name:** Auto-prefilled via Nominatim reverse-geocoding (e.g., "Florence, Italy"), fully editable.
   - **Entry Association (User Choice):**
     - Option A: *Standalone Memory* (displays on global map as an independent pin).
     - Option B: *Attach to a Trip* (dropdown of user's trips or inline button to "+ Create New Trip").
   - **Title:** Memorable highlight (e.g., "Espresso by the Duomo").
   - **Date & Time:** Date-time picker (defaults to now, or auto-populates from photo EXIF if photo added first).
   - **Photo Upload:** Drag-and-drop file selector with instant local thumbnail preview.
   - **Story / Notes:** Rich Markdown-capable text area for personal reflections.
   - **Transport Mode (if attached to trip):** Transport type from previous stop (Flight, Train, Road, Boat, Hike, Walk).
5. User clicks **Save**:
   - Spring Boot uploads photo to user's folder in Supabase Storage, extracts EXIF coordinates/timestamps if available, and persists the record to PostgreSQL with the authenticated `user_id`.
   - The temporary pin transforms into a permanent custom marker, connecting to the trip route line if attached to a trip.

### 5.2 Standalone vs. Trip-Attached Memories

- **Global World Canvas:** Shows all user memories (both standalone pins and trip milestones) as interactive pins, with a scratch/highlight overlay on visited countries.
- **Trip View:** Selecting a specific trip isolates that journey: renders the sequential route line, stats for that trip, and activates the **"Relive Journey"** button.

### 5.3 Route Polylines & Sequencing

- **Geodesic Curved Lines (Great-Circle Arcs):** Stops within a trip are linked using Turf.js great-circle curves. This provides an elegant expedition-map aesthetic that works uniformly across flights, trains, road trips, and sea crossings without external API rate limits.
- **Intraday Sequencing:** Stops on the same date are ordered by `visited_at` timestamp and an editable `sequence_order` index.

### 5.4 "Relive" Mode (Cinematic Journey Tour)

- In Trip view, user clicks **"Relive Journey"**.
- Map UI transitions into a cinematic theater mode with play/pause, timeline scrubber, and speed control ($0.5\times, 1\times, 2\times$).
- The MapLibre camera automatically flies (with smooth bearing, pitch, and zoom transitions) to Stop 1.
- A floating Story Card displays the photo, timestamp, and journal entry for Stop 1.
- After a configurable dwell time, the camera swoops along the route to Stop 2, continuing chronologically through the entire journey.

---

## 6. Backend & Database Schema

### Database Tables (Supabase PostgreSQL)

```sql
-- Users (managed via Supabase Auth, referenced by UUID)
-- auth.users(id)

-- User Profiles (Application-level profile data)
CREATE TABLE user_profiles (
    id UUID PRIMARY KEY, -- Matches auth.users UUID (sub)
    display_name VARCHAR(100),
    bio TEXT,
    home_country VARCHAR(100),
    home_city VARCHAR(100),
    preferred_unit VARCHAR(10) DEFAULT 'KM', -- 'KM' or 'MILES'
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Trips
CREATE TABLE trips (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    start_date DATE,
    end_date DATE,
    cover_image_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Memories (Pins)
CREATE TABLE memories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    trip_id UUID REFERENCES trips(id) ON DELETE SET NULL, -- Optional: NULL for standalone memories
    title VARCHAR(255) NOT NULL,
    story TEXT,
    visited_at TIMESTAMP WITH TIME ZONE NOT NULL, -- Timestamp supports multiple intraday stops
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    location_name VARCHAR(255),
    country VARCHAR(100),
    transport_mode VARCHAR(50), -- FLIGHT, TRAIN, CAR, BOAT, HIKE, OTHER
    sequence_order INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Photos / Media Attachments
CREATE TABLE memory_photos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    memory_id UUID REFERENCES memories(id) ON DELETE CASCADE,
    storage_path TEXT NOT NULL,
    public_url TEXT NOT NULL,
    caption TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### Key Spring Boot Endpoints

- `GET /api/users/profile` - Get authenticated user's profile (auto-creates default profile if first visit).
- `PUT /api/users/profile` - Update profile (display name, bio, home location, preferred unit).
- `GET /api/trips` - List authenticated user's trips.
- `POST /api/trips` - Create a new trip.
- `GET /api/trips/{id}` - Get trip details with ordered memories and GeoJSON route line.
- `GET /api/memories` - List all memories for authenticated user (supports `?tripId=` filter or `?standalone=true`).
- `POST /api/memories` - Multipart endpoint (JSON payload + photo files). Uploads to Supabase Storage, extracts EXIF, and saves memory.
- `PUT /api/memories/{id}` - Update title, story, trip association, or coordinates.
- `DELETE /api/memories/{id}` - Delete memory and associated photos in Supabase Storage.
- `GET /api/stats/footprint` - User's exploration footprint (countries count, total distance traveled, total memories).

---

## 7. What's Left to the Builder

- Exact Spring Boot package structure (`com.roamify...`).
- Specific styling nuances (Tailwind palette, typography, custom marker SVGs).
- Database migration configuration (Flyway).
- Application configuration templates (`application.yml`) for Supabase credentials.
