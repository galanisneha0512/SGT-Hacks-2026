# QuickCourt — Local Sports Facility Booking & Matchmaking

QuickCourt is a full-stack web application connecting **Players**, **Facility Owners**, and **Admins** to discover nearby sports venues, book courts safely without double-booking chaos, split costs in open community matches, and manage facilities end-to-end.

---

## Live Demo

- **Web App (Vercel):** https://quickcourt-psi.vercel.app
- **Backend API (Render):** https://sgt-hacks-2026.onrender.com/api

> **Note for judges:** The backend runs on Render's free tier, so the first request after inactivity may take ~50 seconds to wake up. Subsequent requests are fast.

### Demo Accounts

All seeded accounts share the password **`Password@123`**.

| Role | Email (currently loaded on live DB) | Email (fresh `seed_data.sql`) | Password |
|---|---|---|---|
| **Admin** | `admin@quickcourt.in` | `quickcourt.admin@gmail.com` | `Password@123` |
| **Facility Owner** | `rajesh.owner@quickcourt.in` | `rajesh.verma.qc@gmail.com` | `Password@123` |
| **Facility Owner** | `meera.owner@quickcourt.in` | `meera.nair.qc@gmail.com` | `Password@123` |
| **Player** | `arjun.player@quickcourt.in` | `arjun.sharma.qc@gmail.com` | `Password@123` |
| **Player** | `priya.player@quickcourt.in` | `priya.menon.qc@gmail.com` | `Password@123` |

*(You can also register a brand-new **Player** or **Facility Owner** account from `/register`.)*

---

## Why QuickCourt Stands Out (Engineering Highlights)

1. **Double-Booking Prevention & 5-Minute Checkout Hold**
   - Unpaid `PENDING` slots remain visible to other users until payment succeeds, with a live **5-minute countdown timer** on checkout.
   - Duplicate `PENDING` submissions by the same user reuse the active hold cleanly.
   - At checkout, short-lived InnoDB row locks (`SELECT ... FOR UPDATE`, deterministic `booking → court` lock order) guarantee the **first successful payer always wins**; competing unpaid holds expire automatically.
   - A `@Scheduled` housekeeping job expires abandoned holds after 5 minutes and transitions finished `CONFIRMED` bookings to `COMPLETED`.

2. **Flexible Mid-Slot Pro-Rated Booking**
   - Alongside owner-configured fixed slots (`30 / 45 / 60 min`), players can switch to **Custom time · Pro-rated** (`15-min` steps, min `30 min`) with a **`Play now`** shortcut and pay only for the exact minutes played (e.g., `45 min = 75%` of the hourly rate).
   - Automatically suggests up to 3 nearest open alternative windows if the requested slot overlaps an existing booking or maintenance block.

3. **Mobile-Reliable Auth (No JWT Bloat)**
   - Uses **database-backed opaque `HttpOnly` cookie sessions (`QC_SESSION`)** — SHA-256 hashed 32-byte random tokens stored in `user_sessions` (auto-created on startup, 30-day TTL, hourly cleanup).
   - Survives Render free-tier sleep/restarts/redeploys and immediately reflects profile updates and Admin bans.
   - **Vercel same-origin `/api` reverse proxy** (`vercel.json`) routes all production API traffic through the frontend domain, eliminating mobile third-party cookie blocking (Safari ITP, Brave, Incognito) and preview-URL CORS errors.

4. **Strict Timezone Safety (`Asia/Kolkata`)**
   - JVM and Docker container explicitly run in `Asia/Kolkata` (`IST`), and `CourtService` marks already-started slots as `PAST` (`!slotStart.isAfter(now)`), matching `BookingService` validation and preventing UTC/IST mismatches.

5. **Real-World Geospatial Discovery & Community Coordination**
   - **`Near me`** uses browser geolocation + backend **Haversine distance calculation** (`lat`, `lng`, `radiusKm`), displaying `km` badges and sorting nearest-first with radius filters (`5 / 10 / 20 / 50 km`).
   - Open matches protect capacity with `FOR UPDATE` locks, display live split-cost estimates, support in-app invites (**Accept / Decline**), and unlock teammate **Call / WhatsApp / Email** contacts strictly for fellow joined players and the host.

---

## Tech Stack

- **Backend:** Java 21, Spring Boot 4.2, Spring Security (DB-backed opaque `HttpOnly` cookie auth), Spring JDBC (`JdbcTemplate`), Gradle, Docker
- **Database:** MySQL 8 / **TiDB Cloud Starter** (MySQL-compatible, TLS on port `4000`, 14 core tables + `facility_images` + auto-created `user_sessions`)
- **Frontend:** React 19, Vite 8, React Router 7, Tailwind CSS v4 (`Plus Jakarta Sans` + `DM Sans`, light & high-contrast dark mode, sliding/draggable sidebar, mobile bottom nav bar, Web Audio notification chimes)
- **Integrations & Hosting:** Cloudinary (hosted venue photography), Twilio WhatsApp Content Templates (optional, Java 21 `HttpClient` — zero SDK dependency), **Render** (backend), **Vercel** (frontend)

---

## Architecture & Project Structure

```text
quickcourt/
├── quickcourt/                       # Spring Boot backend (Gradle + Docker)
│   ├── .env.example
│   ├── Dockerfile                    # Multi-stage JDK 21 build + IST runtime
│   └── src/main/
│       ├── java/com/quickcourt/
│       │   ├── config/               # SecurityConfig (stateless filter chain, CORS, RBAC)
│       │   ├── controller/           # REST controllers (Auth, UserProfile, Facility, Court,
│       │   │                         #   Booking, Payment, Review, Match, Enquiry, Notification, Admin)
│       │   ├── dto/                  # Request/response records
│       │   ├── exception/            # GlobalExceptionHandler & custom HTTP exceptions
│       │   ├── model/                # Domain models & enums
│       │   ├── repository/           # JdbcTemplate repositories (row locking, user_sessions)
│       │   ├── security/             # SessionAuthService, SessionAuthFilter, CustomUserDetails
│       │   └── service/              # Transactional services, scheduling, TwilioWhatsAppService
│       └── resources/
│           ├── application.yaml
│           ├── schema.sql            # 14 core tables
│           └── seed_data.sql         # Fresh @gmail.com real-world seed + Cloudinary URLs
└── quickcourt-frontend/              # React + Vite frontend
    ├── vercel.json                   # /api same-origin proxy + SPA rewrites
    └── src/
        ├── components/               # Navbar, sliding Sidebar, mobile bottom bar, VenueMapCard, common UI
        ├── context/                  # AuthContext (session restore + cross-tab sync)
        ├── features/                 # auth, user, facilities, facility-manager, admin
        ├── routes/                   # AppRoutes, ProtectedRoute, RoleRedirect
        ├── services/                 # Fetch API clients (credentials: 'include')
        └── utils/                    # Web Audio notification chimes, WhatsApp helpers, formatters
```

---

## Key Features

### Player
- Venue discovery with search, sport/city/price/environment filters, **`Near me`** geolocation sorting, radius filter, pagination, saved favorites, sliding carousels, and full-card clickability.
- Real-time slot availability grid (`AVAILABLE`, `BOOKED`, `BLOCKED`, `PAST`) **plus** flexible 15-min pro-rated custom time booking with next-open suggestions.
- Simulated checkout supporting **UPI / Card / Net Banking / Cash at Venue** with a 5-minute countdown timer.
- **My Bookings:** upcoming/completed/cancelled/expired views, full payment & refund history, and tiered cancellation:
  - ≥ 24h before slot (or Owner/Admin cancel) → **100%** refund `INITIATED`
  - 6–24h before slot → **70%** refund `INITIATED`
  - < 6h before slot → **0%** refund
- **Community Matches & Find Players:** create/join/leave/cancel matches, split-cost indicator, live player directory with invites (**Accept / Decline**), and **Call / WhatsApp / Email** teammate contacts.
- Reviews & ratings (1 per `COMPLETED` booking), facility enquiries, editable profile/email, and live notifications with toggleable Web Audio chimes.

### Facility Owner
- Create, edit, and view facilities with Cloudinary cover images, weekly operating hours (`court_hours`), custom slot durations (`30 / 45 / 60 min`), maintenance blocks (`court_blocks`), incoming bookings, enquiries, and owner analytics (revenue, booking trends, peak hours).

### Admin
- Approve/reject submitted facilities with reasons, ban/unban users, settle initiated refunds (`24–48h` SLA), view platform bookings/payments, and inspect analytics KPIs.

---

## Core API Overview

| Area | Key Endpoints |
|---|---|
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout` |
| **Users & Profile** | `GET /api/users/me`, `PUT /api/users/me`, `GET /api/users/players` |
| **Discovery & Venues** | `GET /api/sports`, `GET /api/facilities` *(supports `lat`, `lng`, `radiusKm`)*, `GET /api/facilities/{id}`, `GET /api/facilities/{id}/courts`, `GET /api/courts/{id}/availability?date=` |
| **Owner Management** | `POST/PUT/DELETE /api/facilities`, `GET /api/facilities/owner/{id}`, `POST/PUT/DELETE /api/courts`, `PUT /api/courts/{id}/hours`, `GET/POST/DELETE /api/courts/{id}/blocks`, `GET /api/owner/analytics` |
| **Bookings & Payments** | `POST /api/bookings` *(supports `flexible: true`)*, `GET /api/bookings/my`, `GET /api/bookings/owner`, `PATCH /api/bookings/{id}/cancel`, `POST /api/bookings/{id}/payments`, `GET /api/bookings/{id}/payments` |
| **Community & Engagement** | `GET/POST /api/matches`, `POST /api/matches/{id}/join`, `POST /api/matches/{id}/leave`, `POST /api/matches/{id}/invite`, `POST /api/matches/{id}/decline-invite`, `GET /api/matches/{id}/participants`, `GET/POST /api/facilities/{id}/reviews`, `GET/POST /api/enquiries`, `GET /api/notifications` |
| **Admin** | `GET /api/admin/facilities`, `PATCH /api/admin/facilities/{id}/review`, `GET /api/admin/users`, `PATCH /api/admin/users/{id}/status`, `GET /api/admin/bookings`, `GET /api/admin/payments`, `PATCH /api/admin/payments/{id}/complete-refund`, `GET /api/admin/analytics` |

---

## Local Development

### 1. Database
1. Run `quickcourt/src/main/resources/schema.sql` in MySQL 8 (note: `user_sessions` is auto-created by the backend on startup).
2. Run `quickcourt/src/main/resources/seed_data.sql` to load sample venues (with Cloudinary URLs), courts, matches, bookings, reviews, and `@gmail.com` demo users.

### 2. Backend
```bash
cd quickcourt
cp .env.example .env
# Fill in DB_URL, DB_USERNAME, DB_PASSWORD, SERVER_PORT (optional: TWILIO_*)
./gradlew bootRun
```
Runs at `http://localhost:8080`.

### 3. Frontend
```bash
cd quickcourt-frontend
npm install
npm run dev
```
Runs at `http://localhost:5173` (automatically targets `http://localhost:8080/api` in development).

---

## Deployment Configuration

### Backend (Render — Docker)
- **Root Directory:** `quickcourt`
- **Runtime:** `Docker` (`quickcourt/Dockerfile`)
- **Environment Variables:**

| Key | Value / Description |
|---|---|
| `SERVER_PORT` | `8080` |
| `DB_URL` | `jdbc:mysql://<TIDB_HOST>:4000/quickcourt?useSSL=true&requireSSL=true&enabledTLSProtocols=TLSv1.2,TLSv1.3&serverTimezone=Asia/Kolkata` |
| `DB_USERNAME` | `<your-tidb-username>` |
| `DB_PASSWORD` | `<your-tidb-password>` |
| `ALLOWED_ORIGINS` | `https://quickcourt-psi.vercel.app` *(exact origin, no trailing slash)* |
| `COOKIE_SECURE` | `true` |
| `COOKIE_SAME_SITE` | `Lax` *(recommended with Vercel `/api` proxy)* |
| `TWILIO_ACCOUNT_SID` | *(optional)* Twilio Account SID for automated WhatsApp confirmations |
| `TWILIO_AUTH_TOKEN` | *(optional)* Twilio Auth Token |
| `TWILIO_WHATSAPP_FROM` | *(optional)* e.g. `whatsapp:+14155238886` |
| `TWILIO_CONTENT_SID` | *(optional)* Approved `HX...` template (`1=facility, 2=court, 3=timeWindow, 4=bookingRef`) |

### Frontend (Vercel — Vite)
- **Root Directory:** `quickcourt-frontend`
- **Framework Preset:** `Vite`
- `vercel.json` automatically proxies `/api/:path*` → `https://sgt-hacks-2026.onrender.com/api/:path*` and handles SPA route rewrites.
- **No `VITE_API_BASE_URL` required in production** (defaults to same-origin `/api`).

---

## Roadmap
- Owner image upload/delete/set-cover endpoints backed by Cloudinary signed uploads (currently seeded venues display hosted Cloudinary URLs via `facility_images`).
- Email OTP verification on signup & forgot/reset password flow (SMTP provider).
- Scheduled pre-match WhatsApp reminder job (e.g., 1 hour before slot) in addition to booking confirmation.
- Production CSRF hardening (`CookieCsrfTokenRepository`) and automated concurrency/integration tests.
