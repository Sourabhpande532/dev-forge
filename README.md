# EventHub — Tech Events & Workshops Portal (MERN + Redux Toolkit + Tailwind CSS)

A full-stack **EventHub** portal for discovering, bookmarking, registering for, and hosting technical workshops and meetups. Built with an **Express MVC backend (separated DB helper functions above thin controllers)** and a **React + Vite + Redux Toolkit + Axios + Tailwind CSS** frontend.

---

## 1. Tech Stack

- **Backend:** Node.js, Express, MongoDB, Mongoose, `bcryptjs`, `jsonwebtoken`, `cors`, `dotenv`
- **Frontend:** React 18, Vite, Tailwind CSS v4, React Router v6, Redux Toolkit (`@reduxjs/toolkit`, `react-redux`), Axios, React Icons

---

## 2. Project Structure

```text
eventthub-fsp-practice/
├── README.md
├── .gitignore
├── server/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── app.js                     # Explicit CORS whitelist, JSON parser, API router mounts
│       ├── server.js                  # DB connection + Express HTTP startup
│       ├── seed.js                    # Seeds 4 demo users + 16 realistic tech events
│       ├── config/db.js               # Isolated Mongoose connection helper
│       ├── utils/validators.js        # Domain/TLD email regex, ObjectId, future date, safe regex escape
│       ├── models/
│       │   ├── User.js                # password (select: false), role enum, bcrypt pre-save, bookmarks
│       │   ├── Event.js               # category/mode enums, fee >= 0, createdBy ref
│       │   └── Registration.js        # Unique compound index { event, participant }
│       ├── middleware/
│       │   ├── authMiddleware.js      # `protect` JWT check (.select("-password")) & `authorizeRole`
│       │   └── errorMiddleware.js     # Centralized 404 + Mongoose/CORS JSON error handling
│       ├── controllers/               # Verb-first DB helpers at top + thin Express handlers below
│       │   ├── authController.js
│       │   ├── eventController.js
│       │   ├── registrationController.js
│       │   └── bookmarkController.js
│       ├── routes/
│       │   ├── authRoutes.js
│       │   ├── eventRoutes.js
│       │   ├── registrationRoutes.js
│       │   └── bookmarkRoutes.js
│       └── tests/
│           └── api.test.js            # Automated 15-case HTTP + RBAC + CORS test suite
└── client/
    ├── .env.example
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── api/axiosInstance.js       # Base URL + JWT Bearer request interceptor
        ├── store/
        │   ├── store.js               # Redux Toolkit store
        │   └── slices/
        │       ├── authSlice.js       # Login, register, /auth/me hydration, bookmarks sync
        │       ├── eventsSlice.js     # Public discovery, event details, organizer CRUD
        │       └── registrationsSlice.js # Register, withdraw, attendee accept/reject
        ├── utils/formatters.js        # Fee ("Free" when 0), dates, email/future-date checks
        ├── components/
        │   ├── Navbar.jsx             # Strict role nav visibility + <768px mobile menu
        │   ├── EventCard.jsx          # Uniform h-full card with slate/white/teal palette
        │   ├── ProtectedRoute.jsx     # Auth hydration wait + role 403 gate
        │   └── StatusStates.jsx       # Loading, Empty, Error, and Success UI primitives
        └── pages/
            ├── LandingPage.jsx        # `/` — Hero search + categories + featured events
            ├── EventsPage.jsx         # `/events` — 350ms debounced search + URLSearchParams filters
            ├── EventDetailsPage.jsx   # `/events/:id` — Back, Register/Withdraw, Bookmark, Owner links
            ├── LoginPage.jsx          # `/login` — Role tabs, password toggle, Remember Me, demo fills
            ├── RegisterPage.jsx       # `/register` — Role selector, domain/TLD check, eye toggle
            ├── DashboardPage.jsx      # `/dashboard` — Participant tabs / Organizer events & attendees
            └── EventFormPage.jsx      # `/create-event` & `/edit-event/:id` — Fee/date/owner guards
```

---

## 3. Role-Based Visibility & Access Control Matrix

| Feature / Endpoint | Guest | Participant | Organizer |
| :--- | :--- | :--- | :--- |
| Browse `/` & `/events` | Allowed | Allowed | Allowed (Read-Only) |
| **Find Events** Navbar link | Visible | Visible | **Hidden** |
| **Register / Withdraw / Bookmark** | Redirects to `/login` | **Allowed** | **Hidden in UI & `403` on API** |
| **Create / Edit Event & Manage Attendees** | Hidden & `401` | **Hidden in UI & `403` on API** | **Allowed (Owner Only — `403` for other organizers)** |

---

## 4. Interview Walkthrough (How to Explain Every Layer)

### A. Backend Architecture (`server/`)
1. **Separated DB Helpers + Thin Controllers (Verb-First Naming):**
   - Every controller file defines small, verb-first database helper functions at the top (e.g., `findUserByEmail`, `buildEventFilterQuery`, `findEventAttendees`, `updateRegistrationStatusRecord`) and keeps the exported Express handlers thin and readable.
   - *Why:* Separates HTTP request/validation concerns from Mongoose query logic, making every controller easy to read, explain, and test.
2. **Never Exposing `password`:**
   - `User.js` marks `password` with `select: false`, `authMiddleware.js` and `authController.js` explicitly chain `.select("-password")` on lookups, `User` defines a `toJSON` transform removing `password`, and `formatSafeUser()` whitelists safe response fields even right after `User.create()`.
3. **Explicit CORS Whitelist (`server/src/app.js`):**
   - Uses `allowedOrigins` (`process.env.CLIENT_URL` + `http://localhost:5173`) and explicitly specifies allowed HTTP methods and headers (`Content-Type`, `Authorization`). Untrusted origins receive a clean `403`.
4. **Duplicate & Validation Guards:**
   - Email regex enforces a domain + TLD (e.g., `.com`, `.in`), blocking invalid strings like `user@localhost` with `400`.
   - Event creation/editing checks `fee >= 0` and strictly future `eventDate` (`400` on negative fees or past dates).
   - `Registration.js` defines a compound unique index `{ event: 1, participant: 1 }` alongside controller checks so duplicate registrations always fail cleanly (`400`).
5. **Two-Layer Authorization (`protect` -> `authorizeRole` -> Ownership Check):**
   - `protect` verifies the Bearer JWT and attaches `req.user`.
   - `authorizeRole("organizer")` / `authorizeRole("participant")` blocks cross-role requests with `403 Forbidden`.
   - Organizer mutations (`PATCH /api/events/:id`, `GET /api/registrations/event/:eventId`, `PATCH /api/registrations/:regId/status`) also verify `event.createdBy.toString() === req.user._id.toString()` (`403` if a different organizer attempts access).

### B. Frontend Architecture (`client/`)
1. **Axios Interceptor (`client/src/api/axiosInstance.js`):**
   - Automatically injects `Authorization: Bearer <token>` from `localStorage` (when `"Remember Me"` is checked) or `sessionStorage` on every request.
2. **350ms Debounced Search + `useSearchParams` URL Sync (`EventsPage.jsx`):**
   - Typing updates local `searchInput` immediately so typing feels instant.
   - A `350ms` `setTimeout` cleanup debounces changes before syncing `?search=...` into `URLSearchParams`. This guarantees only **1 API request** fires after the user stops typing.
   - Because `search`, `category`, `mode`, `maxFee`, and `sort` are stored in `URLSearchParams`, refreshing with `F5` preserves every filter automatically.
3. **Redux Toolkit Slices (`store/slices/`):**
   - `authSlice`: Handles login/register, `/api/auth/me` session re-hydration on refresh, and instant `toggleEventBookmark` updates across both Event Details and Dashboard.
   - `eventsSlice`: Manages public discovery, event detail fetching, and organizer event stats/archiving.
   - `registrationsSlice`: Keeps `Register Now` ↔ `Withdraw Registration` and Organizer `Accept` / `Reject` attendee statuses synchronized without page reloads.

---

## 5. Setup & Running Locally

### Prerequisites
- Node.js 18+ (tested on Node 20)
- Running local MongoDB (`mongodb://127.0.0.1:27017`) or MongoDB Atlas URI

### 1) Configure & Seed Backend
```bash
cd server
npm install
cp .env.example .env
# Edit .env if needed (PORT=5000, MONGO_URI, JWT_SECRET, CLIENT_URL=http://localhost:5173)
npm run seed
```

#### Seeded Demo Accounts (`Password@123` for all)
- **Participant:** `aarav@eventhub.com`
- **Participant 2:** `meera@eventhub.com`
- **Organizer 1 (Razorpay DevRel):** `priya@razorpay.com`
- **Organizer 2 (Vercel Community India):** `rohan@vercelindia.com`

### 2) Run Automated API + RBAC Tests
```bash
cd server
npm run test:api
```
Verifies 15 end-to-end API tests including `.com`/TLD validation, `password` omission, Participant `403` block on Organizer routes, Organizer `403` block on Participant routes, wrong-owner `403` blocks, past-date/negative-fee validation, and explicit CORS.

### 3) Start Backend & Frontend Dev Servers
In Terminal 1:
```bash
cd server
npm run dev
```

In Terminal 2:
```bash
cd client
npm install
cp .env.example .env
npm run dev
```
Open `http://localhost:5173` in your browser.
