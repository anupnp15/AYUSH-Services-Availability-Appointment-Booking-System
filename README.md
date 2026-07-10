# Frontend Guide

Framework: React 18 + Vite, React Router 6, Axios

## Startup
```
cd frontend
npm install
npm run dev
```
Open the URL printed by Vite (e.g., http://localhost:5173).

Environment:
- `VITE_API_URL` — Backend base URL (default http://localhost:5000)
- `VITE_GOOGLE_MAPS_API_KEY` — Optional; enables JS-based map with markers. Without it, an iframe fallback is used.

Build:
```
npm run build
npm run preview
```

## Routing
Defined in [App.jsx](file:///C:/college%20Project/frontend/src/App.jsx):
- `/` — Home
- `/search` — Search results
- `/centers/:id` — Center details
- `/book/:id` — Booking page
- `/login` — Login
- `/register/user` — Register user
- `/register/center` — Register center owner + center
- `/dashboard/user` — User dashboard
- `/dashboard/center` — Center owner dashboard
- `/dashboard/admin` — Admin dashboard

## Pages and Flows
- Home
  - Near Me: uses browser geolocation to call `/api/centers/search?lat&lng&radiusKm`
  - Browse all: loads verified centers and filters by category
  - Map: [Map.jsx](file:///C:/college%20Project/frontend/src/components/Map.jsx) shows markers; uses iframe when no API key
- Search Results
  - Displays filtered list from the Home search context
- Center Details
  - Loads center and doctors from `/api/centers/:id`
  - Shows availability summary and a map of the location
  - “Book” links navigate to booking with preselected doctor
- Booking
  - Select doctor, date (next 3 days), time slot
  - Validates conflicts via `/api/appointments/booked`
  - Submits to `/api/appointments/book`
- Authentication
  - Login via `/api/auth/login`, stores `token` and `role` in `localStorage`
  - Registration for user and center owner via `/api/auth/register`
- Dashboards
  - User: lists “My Appointments”, cancel via `/api/appointments/:id/cancel`
  - Center: manage centers and doctors, view center bookings via `/api/appointments/center`
  - Admin: verify centers and view all centers/users

## API Client
- Configured in [api.js](file:///C:/college%20Project/frontend/src/api.js)
- Uses `VITE_API_URL` as base; Axios instance exported as `api`

## Assets and Styling
- Entry HTML at [index.html](file:///C:/college%20Project/frontend/index.html)
- Global styles are inline and component-based; tweak as needed


# Environment Configuration

This project has separate environment files for backend and frontend.

## Backend (.env)
Location: `backend/.env`

Required variables:
- `MONGO_URI` — MongoDB connection string (e.g., `mongodb://127.0.0.1:27017/ayush`)
- `MONGO_DB` — Database name (default `ayush`)
- `JWT_SECRET` — Strong secret used to sign JWTs

Example:
```
MONGO_URI=mongodb://127.0.0.1:27017/ayush
MONGO_DB=ayush
JWT_SECRET=replace-with-strong-secret
```

## Frontend (.env)
Location: `frontend/.env`

Variables:
- `VITE_API_URL` — Base URL for API requests (default `http://localhost:5000`)
- `VITE_GOOGLE_MAPS_API_KEY` — Optional; enables JS-based map with markers. Without it, an iframe fallback is used.

Example:
```
VITE_API_URL=http://localhost:5000
VITE_GOOGLE_MAPS_API_KEY=your-google-maps-api-key
```

## Seeding Demo Users
Run the seeding script in the backend to create three accounts:
```
cd backend
npm run seed
```

Created accounts:
- Admin: `admin@ayush.local` / `Passw0rd!`
- Center owner: `center@ayush.local` / `Passw0rd!`
- User: `user@ayush.local` / `Passw0rd!`

Change these credentials in production. You can edit the seeding logic in:
- [seed.js](file:///C:/Jeyanth/college%20Project/backend/src/scripts/seed.js)

# Backend API Reference

Base URL: `http://localhost:5000` (configure via frontend `VITE_API_URL`)

Auth header for protected routes:
```
Authorization: Bearer <jwt>
```

## Health
- GET /api/health — returns `{ status, service }`

## Authentication
- POST /api/auth/register
  - Body: `{ name, email, password, role }` where role ∈ `user|center|admin`
  - Response: `{ token, user }`
- POST /api/auth/login
  - Body: `{ email, password }`
  - Response: `{ token, user }`
- GET /api/auth/me — Auth required
  - Response: `{ id, name, email, role }`
- DELETE /api/auth/me — Auth required
  - Deletes own account; cascades owned centers, doctors, appointments
  - Response: `{ ok: true }`

## Centers
- POST /api/centers — Auth required (center|admin)
  - Body: `{ centerName, address, category, location, geo, services, verified? }`
    - `location`: `{ city, state, pincode }`
    - `geo`: `{ type: "Point", coordinates: [lng, lat] }`
  - Owner is set from JWT `req.user.id`
- GET /api/centers/unverified — Auth required (admin)
- GET /api/centers/all — Auth required (admin); owner populated
- GET /api/centers/mine — Auth required (center|admin); centers for owner or all for admin
- GET /api/centers — Public; verified and not disabled
- GET /api/centers/:id — Public; returns `{ center, doctors }`
- PUT /api/centers/:id — Auth required (center|admin)
- DELETE /api/centers/:id — Auth required (admin); cascades doctors and appointments
- GET /api/centers/search — Public
  - Query: `q, category, lat, lng, radiusKm, today`
  - If `today=true`, only centers with a doctor available on current weekday and not on leave

## Doctors
- POST /api/doctors — Auth required (center|admin)
  - Body: `{ name, specialization, centerId, availability? }`
  - For `center` role, ownership of `centerId` is enforced
- GET /api/doctors — Public
  - Query: `centerId?`
- GET /api/doctors/:id — Public
- PUT /api/doctors/:id — Auth required (center|admin)
  - For `center` role, ownership of associated center enforced
- POST /api/doctors/:id/leave — Auth required (center|admin)
  - Body: `{ date: "YYYY-MM-DD" }`
  - Adds a specific leave date to `leaveDates`
- DELETE /api/doctors/:id/leave — Auth required (center|admin)
  - Query: `date=YYYY-MM-DD`
  - Removes specific leave date from `leaveDates`

## Appointments
- POST /api/appointments/book — Auth required (user|center|admin)
  - Body: `{ centerId, doctorId, date: "YYYY-MM-DD", timeSlot: "HH:MM-HH:MM" }`
  - Validates doctor leave and slot conflicts
- GET /api/appointments/my — Auth required (user|center|admin)
  - Returns appointments for the authenticated user
- PUT /api/appointments/:id/cancel — Auth required (user|center|admin)
  - Response: updated appointment with `status="cancelled"`
- GET /api/appointments/booked — Public
  - Query: `doctorId, date`
  - Response: `{ doctorId, date, slots: ["HH:MM-HH:MM", ...] }`
- GET /api/appointments/center — Auth required (center|admin)
  - Center role: appointments for centers owned by the user
  - Admin role: all appointments

## Services
- POST /api/services — Auth required (center|admin)
  - Body: `{ serviceName, category }`
- GET /api/services — Public

## Roles and Authorization
- Roles: `user`, `center`, `admin`
- Authorization utility enforces role checks on protected routes
- JWT secret: `JWT_SECRET` (set in backend env)

# AYUSH Services Availability — Full Stack App

This project helps users discover AYUSH centers (Ayurveda, Yoga, Siddha, Unani, Homeopathy), view details and doctors, and book appointments. It includes:
- React + Vite frontend with routing, dashboards, booking flow, and map integration
- Node.js + Express backend with JWT authentication, role-based authorization, and MongoDB via Mongoose

## Tech Stack
- Frontend: React 18, React Router 6, Axios, Vite
- Backend: Node.js, Express 5, Helmet, CORS, Morgan, JSON Web Tokens, Mongoose
- Database: MongoDB
- Maps: Google Maps (optional; iframe fallback without API key)

## Project Structure
```
c:\Jeyanth\college Project
├── backend
│   ├── package.json
│   └── src
│       ├── server.js
│       ├── middleware
│       │   └── auth.js
│       ├── models
│       │   ├── User.js
│       │   ├── Center.js
│       │   ├── Doctor.js
│       │   └── Appointment.js
│       ├── routes
│       │   ├── auth.js
│       │   ├── centers.js
│       │   ├── doctors.js
│       │   ├── services.js
│       │   └── appointments.js
│       ├── scripts
│       │   └── seed.js
│       └── utils
│           └── db.js
└── frontend
    ├── package.json
    ├── index.html
    └── src
        ├── main.jsx, App.jsx
        ├── api.js
        ├── components/Map.jsx
        └── pages
            ├── Home.jsx, SearchResults.jsx, CenterDetails.jsx, Booking.jsx
            ├── Login.jsx, RegisterUser.jsx, RegisterCenter.jsx
            └── dashboard/AdminDashboard.jsx, CenterDashboard.jsx, UserDashboard.jsx
```

## Quick Start
1) Prerequisites: Node.js LTS, MongoDB running locally or accessible via URI
2) Backend setup:
   - Create backend env file and install deps
   ```
   cd backend
   npm install
   # .env (example)
   MONGO_URI=mongodb://127.0.0.1:27017/ayush
   MONGO_DB=ayush
   JWT_SECRET=replace-with-strong-secret
   ```
   - Start backend dev server
   ```
   npm run dev
   ```
   - Seed demo users (admin, center, user)
   ```
   npm run seed
   ```
3) Frontend setup:
   - Create frontend env file and install deps
   ```
   cd ../frontend
   npm install
   # .env (example)
   VITE_API_URL=http://localhost:5000
   # Optional for JS map; iframe fallback works without it
   VITE_GOOGLE_MAPS_API_KEY=your-key
   ```
   - Start frontend dev server
   ```
   npm run dev
   ```
   - Open the app at the shown local URL

## Authentication and Roles
- Roles: user, center, admin
- JWT-based auth; send `Authorization: Bearer <token>` to protected endpoints
- Core flows:
  - Register/Login via backend auth routes
  - Users book/cancel own appointments
  - Center owners manage their centers, doctors, and view center appointments
  - Admins verify/manage centers and list users

## Data Models
- User: name, email, password (hashed), role
- Center: centerName, address, category, location (city/state/pincode), geo {type, coordinates}, services[], verified, disabled, owner
- Doctor: name, specialization, centerId, availability[{weekday, slots[]}], onLeave, leaveDates[]
- Appointment: userId, centerId, doctorId, date (YYYY-MM-DD), timeSlot ("HH:MM-HH:MM"), status

## Backend API Reference
See detailed endpoints and request/response notes here:
- [API.md](file:///C:/Jeyanth/college%20Project/docs/API.md)

Key base routes:
- /api/health — health check
- /api/auth — register, login, me, delete me
- /api/centers — public list, details, search; owner/admin management
- /api/doctors — list/create/update; leave dates management
- /api/appointments — booking, cancel, my appointments, center view, booked slots
- /api/services — CRUD for service catalog (center/admin)

## Frontend Overview
- Routing in [App.jsx](file:///C:/Jeyanth/college%20Project/frontend/src/App.jsx): Home, Search, Center details, Booking, Auth pages, Dashboards
- API client base URL from [api.js](file:///C:/Jeyanth/college%20Project/frontend/src/api.js)
- Map component uses Google Maps when a key is provided; otherwise an iframe fallback in [Map.jsx](file:///C:/Jeyanth/college%20Project/frontend/src/components/Map.jsx)
- Dashboards:
  - User: view/cancel appointments
  - Center: manage centers, doctors, availability, and bookings
  - Admin: verify centers, list users/centers

## Environment Variables
Detailed environment variables for backend and frontend:
- [ENV.md](file:///C:/Jeyanth/college%20Project/docs/ENV.md)

## Development and Build
- Frontend: `npm run dev`, `npm run build`, `npm run preview`
- Backend: `npm run dev`, `npm start`, `npm run seed`

## Deployment Notes
- Set `VITE_API_URL` to your backend URL
- Provide a `JWT_SECRET` and `MONGO_URI` in backend environment
- Optionally set `VITE_GOOGLE_MAPS_API_KEY` for richer map experiences

## License
Internal/student project; add a license if publishing publicly.
