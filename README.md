# QuickCourt — Local Sports Facility Booking & Matchmaking

QuickCourt connects **Players**, **Facility Owners**, and **Admins** to discover local sports venues, book time slots without double-booking chaos, split costs in open community matches, and manage venues end-to-end.

---

## Tech Stack

- **Backend:** Java 21, Spring Boot 4.2, Spring Security (session-based `HttpOnly` `JSESSIONID` cookie auth — no JWT), Spring JDBC (`JdbcTemplate`), Gradle
- **Database:** MySQL (14 core tables + `facility_images`)
- **Frontend:** React 19, Vite 8, React Router 7, Tailwind CSS v4 (responsive District Play-inspired UI with dark mode, sliding navigation drawer, mobile bottom bar, smooth section transitions, and notification chimes)

---

## Project Structure

```text
quickcourt/
├── quickcourt/               # Spring Boot backend (Gradle)
│   ├── .env.example
│   └── src/main/
│       ├── java/com/quickcourt/
│       │   ├── config/       # SecurityConfig (session cookie + RBAC + CORS)
│       │   ├── controller/   # REST controllers (Auth, Facility, Court, Booking, Payment, Review, Match, Enquiry, Notification, Admin)
│       │   ├── dto/          # Request/response records
│       │   ├── exception/    # GlobalExceptionHandler, Conflict/NotFound/Forbidden exceptions
│       │   ├── model/        # Domain models & enums
│       │   ├── repository/   # JdbcTemplate repositories with row-level locking
│       │   ├── security/     # CustomUserDetails & CustomUserDetailsService
│       │   └── service/      # Transactional business logic & scheduling
│       └── resources/
│           ├── application.yaml
│           └── schema.sql
└── quickcourt-frontend/      # React + Vite frontend
    └── src/
        ├── components/       # Layout (Navbar, sliding Sidebar drawer, bottom mobile bar) & common UI
        ├── context/          # AuthContext (session cookie restore via /api/auth/me)
        ├── features/         # auth, user, facilities, facility-manager, admin
        ├── routes/           # AppRoutes, ProtectedRoute, RoleRedirect
        ├── services/         # Fetch API clients (credentials: 'include')
        └── utils/            # Notification sound (Web Audio chime), constants, formatters
```

---

## Getting Started

### 1. Database Setup
1. Create the MySQL database and tables using `quickcourt/src/main/resources/schema.sql`.
2. Optional: create the `facility_images` table if using venue images.
3. Sample seeded accounts (if loaded with the BCrypt hash for `Password@123`):
   - **Admin:** `admin@quickcourt.in` / `Password@123`
   - **Owner:** `rajesh.owner@quickcourt.in` / `Password@123`
   - **Player:** `arjun.player@quickcourt.in` / `Password@123`

### 2. Backend Setup
```bash
cd quickcourt
cp .env.example .env
# Edit .env with your MySQL credentials (DB_URL, DB_USERNAME, DB_PASSWORD, SERVER_PORT)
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

## Key Features Implemented

### Core MVP
- **Cookie-Based Authentication & RBAC:** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout` with `HttpOnly`, `SameSite=Lax` `JSESSIONID` cookies.
- **Venue Discovery & Filtering:** Search, city, sport, `minPrice`/`maxPrice`, pagination, plus batch-loaded `startingPrice`, `averageRating`, and `reviewCount`.
- **Courts & Real-Time Slot Grid:** Per-day weekly hours, maintenance blocks, `AVAILABLE` / `BOOKED` / `BLOCKED` / `PAST` slot grid.
- **Double-Booking Prevention & 5-Min Payment Window:**
  - Unpaid `PENDING` slots remain visible to others until payment succeeds.
  - At checkout, short-lived InnoDB row locks (`SELECT ... FOR UPDATE`, ordered `booking → court`) guarantee the **first successful payer wins**; competing `PENDING` attempts expire automatically.
  - A `@Scheduled` job expires abandoned `PENDING` bookings after 5 minutes and marks finished `CONFIRMED` bookings as `COMPLETED`.
- **Tiered Cancellation & Asynchronous Refunds (24–48h SLA):**
  - Owner/Admin cancel or ≥ 24h before slot → **100%** refund `INITIATED`
  - 6–24h before slot → **70%** refund `INITIATED`
  - < 6h before slot → **0%** refund
  - Admin settles initiated refunds via `PATCH /api/admin/payments/{paymentId}/complete-refund`.
- **Facility & Court Management + Admin Approval Flow:** Draft/Pending/Approved/Rejected/Inactive workflow with ownership checks derived strictly from the authenticated principal.

### Community, Governance & UX
- **Matchmaking & Player Invites:** Create/join/leave/cancel open matches with live player counts, split-cost indicator, `FOR UPDATE` capacity protection, player directory (`GET /api/users/players`), and **in-app invite notifications with Accept / Decline buttons**.
- **Notifications with Sound:** Unread polling with a pleasant Web Audio API chime, sound ON/OFF toggle, and test button.
- **Reviews & Ratings:** 1 review per `COMPLETED` booking with average rating summary.
- **Enquiries:** Player enquiries and owner responses.
- **Owner & Admin Analytics + Governance:** User ban/unban, payment logs, monthly trends, bookings by sport, peak hours, top facilities, and settled vs. pending refunds.
- **Responsive Mobile-First UI:** Sliding desktop sidebar toggle, mobile slide-over drawer, fixed bottom tab bar, smooth section auto-scroll from court → slots → right-hand/bottom payment panel, dark mode, and hover/press animations.

---

## Pending / Roadmap
- **Cloudinary image upload & gallery integration** (`facility_images` table ready; backend upload endpoint and frontend `uploadService.js` cookie update pending).
- **OTP verification on signup & forgot/reset password** (SMTP/email provider integration).
- **Production hardening & deployment** (CSRF token cookie, `Secure` cookie flag over HTTPS, cloud deployment for frontend and backend).
- **Automated unit & concurrency tests** (double-booking stress test).
