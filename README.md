# QuickCourt — Local Sports Facility Booking & Matchmaking

QuickCourt connects **Players**, **Facility Owners**, and **Admins** to discover local sports venues, book time slots without double-booking chaos, split costs in open community matches, and manage venues end-to-end.

## Live Demo

- **Frontend (Vercel):** https://quickcourt-psi.vercel.app
- **Backend API (Render):** https://sgt-hacks-2026.onrender.com/api

> **Note:** The backend runs on Render's free tier, so the first request after inactivity may take ~50 seconds to wake up.

### Demo Accounts

All seeded accounts share the password **`Password@123`**:

| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@quickcourt.in` | `Password@123` |
| **Facility Owner** | `rajesh.owner@quickcourt.in` | `Password@123` |
| **Facility Owner** | `meera.owner@quickcourt.in` | `Password@123` |
| **Player** | `arjun.player@quickcourt.in` | `Password@123` |
| **Player** | `priya.player@quickcourt.in` | `Password@123` |

---

## Tech Stack

- **Backend:** Java 21, Spring Boot 4.2, Spring Security (session-based `HttpOnly` `JSESSIONID` cookie auth — no JWT), Spring JDBC (`JdbcTemplate`), Gradle, Docker
- **Database:** MySQL 8 / **TiDB Cloud Starter** (MySQL-compatible, TLS over port `4000`, 14 core tables + `facility_images`)
- **Frontend:** React 19, Vite 8, React Router 7, Tailwind CSS v4 (`Plus Jakarta Sans` + `DM Sans`, light/high-contrast dark mode, sliding/draggable sidebar, mobile bottom bar, and Web Audio notification chimes)
- **Media & Hosting:** Cloudinary (hosted venue photography), **Render** (backend), **Vercel** (frontend)

---

## Project Structure

```text
quickcourt/
├── quickcourt/               # Spring Boot backend (Gradle + Docker)
│   ├── .env.example
│   ├── Dockerfile
│   └── src/main/
│       ├── java/com/quickcourt/
│       │   ├── config/       # SecurityConfig (env-configurable CORS, cookie flags & RBAC)
│       │   ├── controller/   # REST controllers (Auth, UserProfile, Facility, Court, Booking, Payment, Review, Match, Enquiry, Notification, Admin, Owner)
│       │   ├── dto/          # Request/response records
│       │   ├── exception/    # GlobalExceptionHandler, Conflict/NotFound/Forbidden exceptions
│       │   ├── model/        # Domain models & enums
│       │   ├── repository/   # JdbcTemplate repositories with row-level locking
│       │   ├── security/     # CustomUserDetails & CustomUserDetailsService
│       │   └── service/      # Transactional business logic & scheduled cleanup
│       └── resources/
│           ├── application.yaml
│           ├── schema.sql
│           └── seed_data.sql
└── quickcourt-frontend/      # React + Vite frontend
    ├── vercel.json           # SPA rewrite config
    └── src/
        ├── components/       # Layout (Navbar, sliding Sidebar, mobile bottom bar, PageShell) & common UI
        ├── context/          # AuthContext (session restore + cross-tab sync)
        ├── features/         # auth, user, facilities, facility-manager, admin
        ├── routes/           # AppRoutes, ProtectedRoute, RoleRedirect
        ├── services/         # Fetch API clients (credentials: 'include')
        └── utils/            # Notification sound (Web Audio chime), constants, formatters
```

---

## Local Development

### 1. Database Setup
1. Create the MySQL database and tables using `quickcourt/src/main/resources/schema.sql` (plus the `facility_images` table).
2. Load sample data using `quickcourt/src/main/resources/seed_data.sql` (or your consolidated SQL script with Cloudinary URLs).

### 2. Backend Setup
```bash
cd quickcourt
cp .env.example .env
# Edit .env with your local MySQL credentials (DB_URL, DB_USERNAME, DB_PASSWORD, SERVER_PORT)
./gradlew bootRun
```
Backend runs on `http://localhost:8080`.

### 3. Frontend Setup
```bash
cd quickcourt-frontend
npm install
npm run dev
```
Frontend runs on `http://localhost:5173`.

---

## Deployment Configuration

### Database (TiDB Cloud Starter)
- Create a free **Starter** cluster and run the `quickcourt` schema (15 tables) + seed inserts in the TiDB SQL Editor.

### Backend (Render — Docker)
- **Root Directory:** `quickcourt`
- **Runtime:** `Docker` (`quickcourt/Dockerfile`)
- **Environment Variables:**

| Key | Example / Value |
|---|---|
| `SERVER_PORT` | `8080` |
| `DB_URL` | `jdbc:mysql://<TIDB_HOST>:4000/quickcourt?useSSL=true&requireSSL=true&enabledTLSProtocols=TLSv1.2,TLSv1.3&serverTimezone=Asia/Kolkata` |
| `DB_USERNAME` | `<your-tidb-username>` |
| `DB_PASSWORD` | `<your-tidb-password>` |
| `ALLOWED_ORIGINS` | `https://quickcourt-psi.vercel.app` *(exact origin, no trailing slash; comma-separate for multiple)* |
| `COOKIE_SECURE` | `true` |
| `COOKIE_SAME_SITE` | `None` |

### Frontend (Vercel — Vite)
- **Root Directory:** `quickcourt-frontend`
- **Framework Preset:** `Vite` (SPA rewrites via `vercel.json`)
- **Environment Variable** (Type: **Config**, not Secret):

| Key | Value |
|---|---|
| `VITE_API_BASE_URL` | `https://sgt-hacks-2026.onrender.com/api` *(must end with `/api`, no trailing slash)* |

---

## Key Features Implemented

### Core MVP
- **Cookie-Based Authentication & RBAC:** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout` with `HttpOnly` `JSESSIONID` cookies, cross-tab session sync, and editable profile/email with live session refresh.
- **Venue Discovery & Filtering:** Search, city, sport, `minPrice`/`maxPrice`, pagination, sliding carousels, full-card clickable navigation, Cloudinary cover photos, and batch-loaded `startingPrice`, `averageRating`, and `reviewCount`.
- **Courts & Real-Time Slot Grid:** Per-day weekly hours, maintenance blocks, `AVAILABLE` / `BOOKED` / `BLOCKED` / `PAST` slot grid.
- **Double-Booking Prevention & 5-Min Payment Window:**
  - Unpaid `PENDING` slots remain visible to others until payment succeeds, with a live **5-minute countdown timer** on checkout.
  - Duplicate `PENDING` requests by the same user reuse the active hold instead of creating conflicting rows.
  - At checkout, short-lived InnoDB row locks (`SELECT ... FOR UPDATE`, ordered `booking → court`) guarantee the **first successful payer wins**; competing `PENDING` attempts expire automatically.
  - A `@Scheduled` job expires abandoned `PENDING` bookings after 5 minutes and marks finished `CONFIRMED` bookings as `COMPLETED`.
- **Tiered Cancellation & Asynchronous Refunds (24–48h SLA):**
  - Owner/Admin cancel or ≥ 24h before slot → **100%** refund `INITIATED`
  - 6–24h before slot → **70%** refund `INITIATED`
  - < 6h before slot → **0%** refund
  - Full payment & refund history rendered in My Bookings; Admin settles initiated refunds via `PATCH /api/admin/payments/{paymentId}/complete-refund`.
- **Facility & Court Management + Admin Approval Flow:** Draft/Pending/Approved/Rejected/Inactive workflow with cover photos in My Facilities and ownership checks derived strictly from the authenticated principal.

### Community, Governance & UX
- **Matchmaking & Player Invites:** Create/join/leave/cancel open matches with live player counts, split-cost indicator, `FOR UPDATE` capacity protection, player directory (`GET /api/users/players`), teammate contact options, and **in-app invite notifications with Accept / Decline actions**.
- **Notifications with Sound:** Unread polling with a Web Audio API chime, sound ON/OFF toggle, and test button.
- **Reviews & Ratings:** 1 review per `COMPLETED` booking with average rating summary.
- **Enquiries:** Player enquiries and owner responses.
- **Owner & Admin Analytics + Governance:** User ban/unban, payment logs, monthly trends, bookings by sport, peak hours, top facilities, and settled vs. pending refunds.
- **Responsive Mobile-First UI:** Sliding/draggable desktop sidebar, mobile slide-over drawer, fixed bottom tab bar, back button navigation, WhatsApp booking reminder launcher, smooth scroll flow from court → slots → payment summary, and high-contrast dark mode.

---

## Pending / Roadmap
- **Dynamic Cloudinary image upload API** (seeded venues already use hosted Cloudinary URLs via `facility_images`; owner upload/delete/set-cover endpoints and frontend integration pending).
- **OTP verification on signup & forgot/reset password** (requires SMTP/email provider integration).
- **CSRF cookie hardening** (`CookieCsrfTokenRepository` for production).
- **Automated unit & concurrency tests** (double-booking stress test).
