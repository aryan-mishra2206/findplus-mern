# Find+Doctor - MERN Doctor Appointment Platform

A full-stack **MongoDB Atlas + Express + React + Node.js** application where patients find the right
doctor and book live time slots, doctors manage their schedule, and an admin runs the clinic.
This is a complete rebuild of the original PHP/MySQL project, keeping its three roles and booking
rules and adding new features.

## Innovative features
| Feature | What it does |
|---|---|
| **Smart doctor finder** | Patient types symptoms ("cough and chest pain"); the API scores every specialization by keyword match and returns the best departments with their top-rated doctors (guidance only, with an emergency disclaimer). |
| **Live slot engine** | 30-minute slots generated from each doctor's hours and working days, minus booked and past slots (clinic timezone aware). |
| **Database-level double-booking protection** | A unique sparse index (`slotKey`) makes it impossible for two patients to book the same slot, even with simultaneous requests. Cancelling frees the slot. |
| **Ratings and reviews** | Patients rate completed visits; doctor averages update automatically. |
| **Doctor self-service** | Doctors set their own working days and hours. |
| **Admin analytics** | Status breakdown, busiest departments and next-7-days workload (pure Tailwind bars). |
| **Role-based security** | JWT auth, bcrypt hashing, rate-limited login, Zod validation, Helmet, CORS allow-list, block/unblock users (blocked users are locked out immediately). |

## Requirements checklist (1-15)
| # | Requirement | Where |
|---|---|---|
| 1 | Multiple components | `client/src/components` (26 reusable components) and `client/src/pages` |
| 2 | Responsive design | Mobile-first Tailwind; nav collapses to a hamburger; tables turn into cards on phones (`ResponsiveTable.jsx`) |
| 3 | Tailwind CSS | `tailwind.config.js`, `src/index.css`, utility classes everywhere |
| 4 | Fetch API | `client/src/api/client.js` (single fetch wrapper) and `api/index.js` |
| 5 | Error handling | Client: `ApiError`, `ErrorState`, `ErrorBoundary`, toasts, field errors. Server: `middleware/error.js` maps Zod / Mongoose / duplicate-key / JWT errors to clean JSON |
| 6 | Props and state | Every component, e.g. `DoctorCard`, `SlotPicker`, `useState` in all pages |
| 7 | Conditional rendering | Role-based navbar, loading / error / empty states, doctor panel on the booking page, status-dependent action buttons |
| 8 | Router + protected routes | `App.jsx`, `components/ProtectedRoute.jsx` (role guards, `GuestRoute`, redirect back after login, lazy-loaded role areas) |
| 9 | Forms + validation | Login, Register, Booking, Admin doctor form, Availability, Review; shared `useForm` hook, inline errors, server errors mapped to fields |
| 10 | Hooks / Context | `AuthContext`, `ToastContext`; hooks `useForm`, `useFetch`, `useDebounce`, `useDocumentTitle`, plus `useMemo`, `useCallback`, `useRef`, `useEffect` |
| 11 | REST API | `server/src/routes/index.js` (30+ endpoints, listed below) |
| 12 | Environment variables | `server/.env` (DB URI, JWT secret, CORS, timezone...) and `client/.env`; only `.env.example` files are committed |
| 13 | MongoDB | Data layer is MongoDB with indexes and aggregation pipelines |
| 14 | MongoDB Atlas | `MONGODB_URI` takes an Atlas `mongodb+srv://` string (setup below) |
| 15 | Mongoose schemas | `server/src/models`: `User`, `Doctor`, `Patient`, `Specialization`, `Appointment` |

## Project structure
```
findplus-mern/
  server/                 Express + Mongoose API
    src/config            env validation, MongoDB connection
    src/models            Mongoose schemas
    src/controllers       business logic
    src/routes            REST routes
    src/middleware        auth (JWT + roles), validation, error handling
    src/validators        Zod schemas
    src/seed/seed.js      demo data
    tests/api.test.js     22 integration tests
  client/                 React (Vite) + Tailwind
    src/api               fetch wrapper + endpoint functions
    src/context           Auth + Toast providers
    src/hooks             useFetch, useForm, useDebounce ...
    src/components        reusable UI
    src/pages             public, patient, doctor, admin pages
```

## Setup

### 1. Create a free MongoDB Atlas database
1. Sign up at https://www.mongodb.com/atlas and create a free **M0** cluster.
2. **Database Access** -> Add Database User (username + password; avoid special characters in the password or URL-encode them).
3. **Network Access** -> Add IP Address -> *Allow access from anywhere* (`0.0.0.0/0`) for development.
4. **Database** -> Connect -> Drivers -> copy the connection string.

### 2. Configure environment variables
```bash
cd server
cp .env.example .env
```
Edit `server/.env`:
```
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/findplus?retryWrites=true&w=majority
JWT_SECRET=<long random string>      # node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```
The server refuses to start (with a clear message) if these are missing. The client needs no `.env` in development.

### 3. Install, seed, run
Requires Node.js 18 or newer.
```bash
# from the project root
npm run install-all
npm run seed          # creates demo data in your Atlas database
npm run dev           # API on :5000, React on :5173
```
Open **http://localhost:5173**.

### Demo logins (created by the seed)
| Role | Email | Password |
|---|---|---|
| Admin | admin@findplus.com | Admin@123 |
| Doctor | doctor1@findplus.com (to doctor7) | Doctor@123 |
| Patient | patient@findplus.com | Patient@123 |

Change these before deploying anywhere public (`SEED_*_PASSWORD` variables, or change them in the app).
`npm run seed -- --reset` wipes all collections first.

### Production build
```bash
npm run build         # builds client/dist
npm start             # Express serves the API and the built React app on PORT
```
To host separately (e.g. Vercel + Render), set `VITE_API_URL=https://your-api/api` in the client and
`CLIENT_URL=https://your-frontend` in the server.

### Tests
```bash
MONGODB_URI_TEST=<uri of a SEPARATE test database> npm test
```
Covers validation, auth, role access, booking, concurrent double-booking, status flow, reviews and admin CRUD.

## Who can see what
- **Patient**: search doctors, book, see and cancel only their own appointments, rate completed visits.
- **Doctor**: sees only their own appointments (filter by date, status, patient); confirm / complete / cancel; edits own availability.
- **Admin**: dashboard analytics; add / edit / block / delete doctors; block patients; manage every appointment.
Guards exist on both sides: React routes redirect, and the API independently returns 401 / 403.

## REST API summary (`/api`)
```
POST /auth/register  POST /auth/login  GET /auth/me
GET  /specializations  GET /doctors?q=&specialization=&sort=  GET /doctors/:id
GET  /doctors/:id/slots?date=  GET /doctors/:id/reviews  GET /recommend?symptoms=
POST /appointments  GET /appointments/mine  PATCH /appointments/:id/status  POST /appointments/:id/review
GET/PUT /doctor/me  GET /doctor/stats  GET /doctor/appointments
GET /admin/stats  GET/POST /admin/doctors  PUT/DELETE /admin/doctors/:id  PATCH /admin/doctors/:id/toggle
GET /admin/patients  PATCH /admin/patients/:id/toggle  GET /admin/appointments  DELETE /admin/appointments/:id
```

## Troubleshooting
- **"MongoDB connection failed"**: check the password in `MONGODB_URI` and that your IP is allowed in Atlas Network Access.
- **"Missing required environment variable"**: you have not created `server/.env`.
- **Login works but pages say "session expired"**: JWT_SECRET changed after login; log in again.
