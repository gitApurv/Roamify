# Roamify 🌍✨

> **Interactive Personal Travel Memory Vault**  
> Map your journeys, capture memories with double-tap precision, and relive your adventures with cinematic camera swoops.

---

## 🌟 Highlights & Features

- 🗺️ **Interactive World Map & Scratch Map Glow**: Seamless MapLibre GL canvas rendered with CartoDB Voyager vector tiles, supporting multi-touch gestures, double-tap pin drops, antimeridian coordinate wrapping, and dynamic polygon highlights illuminating visited countries with an ambient glow.
- 📍 **Double-Tap Pinning & Reverse-Geocoding**: Double-click or touch double-tap anywhere on Earth to drop a memory pin. Automatically resolves City and Country via OpenStreetMap Nominatim with graceful fallback for manual input.
- 🌐 **Geodesic Great-Circle Routes**: Computes curved arcs between trip stops using Turf.js geodesic algorithms (`@turf/great-circle`), rendered as high-contrast dashed polylines with translucent glow casings.
- 🎬 **Cinematic "Relive Mode" & Scrubber**: Theatrical camera tour flying sequentially through trip stops (`map.flyTo` with dynamic azimuth bearing calculation, 45° pitch, and zoom transitions), synchronized with floating glassmorphic StoryCards, interactive timeline scrubber, and speed controls (`1x`, `1.5x`, `2x`).
- 📊 **Real-Time Footprint HUD & Unit Toggle**: Tracks total countries visited, exploration list, total memories logged, and cumulative distance dynamically toggling between kilometers and miles based on profile preferences.
- 📦 **Zero Data Lock-in Vault Export**: 1-click client-side JSON export compiling your entire travel history—profile, journeys, memories, coordinates, stories, and photo URLs—into a portable, standards-compliant JSON file.
- 📸 **Rich Media & EXIF Extraction**: Uploads photos to Supabase Storage with local client preview, automated memory leak cleanup, and server-side EXIF GPS coordinate and date extraction.
- 🔒 **Multi-Tenant Isolation & JWT Security**: Every query and upload is strictly scoped to the authenticated Supabase user ID, rejecting expired or unauthenticated requests with HTTP 401.

---

## 🏗️ Architecture & Tech Stack

```
Roamify Architecture:
┌────────────────────────────────────────────────────────┐
│                   React 18 SPA (Vite)                  │
│  - MapLibre GL JS (CartoDB tiles)                      │
│  - Turf.js Geodesic Great-Circle Routes                │
│  - Relive Mode Camera Controller & StoryCards          │
│  - Tailwind CSS + Lucide Icons                         │
└─────────────────────────┬──────────────────────────────┘
                          │ HTTP REST / Multipart Form Data
┌─────────────────────────▼──────────────────────────────┐
│              Spring Boot 3.3 REST API (Java 21)         │
│  - Spring Security (OAuth2 Resource Server / JWT)      │
│  - Spring Data JPA + Flyway Database Migrations        │
│  - EXIF Metadata Reader (com.drewnoakes)               │
│  - Supabase Storage Client                             │
└─────────────────────────┬──────────────────────────────┘
                          │ PostgreSQL Connection / Storage API
┌─────────────────────────▼──────────────────────────────┐
│               Supabase Cloud Platform                  │
│  - Managed PostgreSQL Database                         │
│  - Object Storage Bucket (`photos`)                    │
│  - JWT Bearer Authentication                           │
└────────────────────────────────────────────────────────┘
```

### Backend
- **Language**: Java 21
- **Framework**: Spring Boot 3.3.5
- **Persistence**: Spring Data JPA, Hibernate ORM 6.5
- **Database Migrations**: Flyway
- **Security**: Spring Security 6 (OAuth2 Resource Server / JWT Bearer)
- **Media Processing**: `metadata-extractor` (EXIF GPS parsing)
- **Code Standards**: Diffplug Spotless (`google-java-format`)

### Frontend
- **Framework**: React 18 with TypeScript 5
- **Build Tool**: Vite 5
- **Styling**: Tailwind CSS
- **Map Engine**: MapLibre GL JS 4.7
- **Geospatial Algorithms**: `@turf/great-circle`
- **Icons**: Lucide React
- **Testing**: Vitest + React Testing Library

---

## 🚀 Getting Started

### Prerequisites
- **Java 21+** (`java -version`)
- **Maven 3.9+** (`mvn -v`)
- **Node.js 20+** and **npm 10+** (`node -v`)
- A free [Supabase](https://supabase.com) account (or a local PostgreSQL instance)

---

### 1. Supabase Setup

1. Create a new project in the Supabase Dashboard.
2. In **Storage**, create a new public bucket named `photos`.
3. In **Project Settings** $\to$ **API**:
   - Note the **Project URL** (`https://<project-ref>.supabase.co`).
   - Note the **anon public key**.
   - Note the **service_role secret key**.
   - Under **JWT Settings**, note the **JWT Secret**.
4. In **Project Settings** $\to$ **Database**:
   - Copy the direct connection string (`postgresql://postgres:<password>@db.<project-ref>.supabase.co:5432/postgres`).

---

### 2. Backend Configuration & Launch

1. Configure development credentials:
   ```bash
   cd backend
   cp src/main/resources/application-dev.yml.example src/main/resources/application-dev.yml
   ```
   Edit `src/main/resources/application-dev.yml` with your database password and Supabase keys, or set the corresponding environment variables:
   - `SUPABASE_DB_URL`
   - `SUPABASE_DB_PASSWORD`
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `SUPABASE_JWT_SECRET`

2. Run database migrations and launch the backend:
   ```bash
   mvn clean spring-boot:run
   ```
   The API will start on `http://localhost:8080`. Flyway automatically creates and updates database tables.

---

### 3. Frontend Configuration & Launch

1. Install dependencies:
   ```bash
   cd frontend
   npm install
   ```

2. Start the Vite development server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173` in your browser. Vite proxies `/api` requests to `http://localhost:8080`.

---

## 🧪 Running Tests & Verification

### Frontend Test Suite (87 tests across 16 suites)
```bash
# Run unit, component, and full lifecycle integration tests with Vitest
npm test --prefix frontend

# Run linter and type-checker
npm run lint --prefix frontend
npm run build --prefix frontend
```

### Backend Test Suite (33 tests across slice, security, and controller layers)
```bash
# Run Spring Boot slice tests, security tests, and controller integration tests
mvn test -f backend/pom.xml

# Check code formatting standards
mvn spotless:check -f backend/pom.xml
```

---

## 📖 API Reference Summary

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| `GET` | `/api/health` | Health check probe | No |
| `GET` | `/api/users/profile` | Retrieve user profile (just-in-time creation) | Yes |
| `PUT` | `/api/users/profile` | Update profile preferences and home base | Yes |
| `GET` | `/api/trips` | List all journeys for authenticated user | Yes |
| `POST` | `/api/trips` | Create a new trip | Yes |
| `GET` | `/api/trips/{id}` | Retrieve specific trip details | Yes |
| `DELETE` | `/api/trips/{id}` | Delete a trip | Yes |
| `GET` | `/api/memories` | List memories (filter by `?tripId=` or `?standalone=true`) | Yes |
| `POST` | `/api/memories` | Create memory with multipart photo and coordinates | Yes |
| `GET` | `/api/memories/{id}` | Retrieve single memory | Yes |
| `PUT` | `/api/memories/{id}` | Update memory metadata or trip association | Yes |
| `DELETE` | `/api/memories/{id}` | Delete memory and purge photos from Supabase Storage | Yes |
| `GET` | `/api/stats/footprint` | Aggregate visited countries count, list, and distance | Yes |

---

## 🛡️ Key Guarantees & Edge Handling

1. **Double-Tap Coordinate Boundary Violations**: Coordinates outside latitude $[-90, 90]$ or longitude $[-180, 180]$ are rejected at both client validation and backend API layers. Panning past the antimeridian is automatically normalized via `e.lngLat.wrap()`.
2. **Reverse-Geocoding Resilience**: OpenStreetMap Nominatim calls feature an `AbortController` timeout (5,000ms). If offline or timed out, location input gracefully falls back to manual entry without blocking memory creation.
3. **Relive Mode with Fewer than 2 Stops**: Triggering Relive mode on an empty trip displays a friendly guidance banner; a single-stop trip centers the camera at 45° pitch and displays the StoryCard with Next/Prev disabled, preventing camera loop crashes.
4. **Photo Size & Format Constraints**: Uploads are restricted to valid image MIME types and capped at 10MB per file with client-side validation and Spring Boot multipart limits.
5. **Zero Memory Leaks**: Generated object URLs (`URL.createObjectURL`) for photo previews are revoked upon replacement, modal closure, or unmount.

---

## 📄 License
This project is licensed under the MIT License.
