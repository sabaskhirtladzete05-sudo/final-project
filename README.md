# FitPulse AI

Adaptive AI coaching system built for real schedules — train smarter and stay consistent without guilt when life gets busy.

## Project Goal
FitPulse AI replaces rigid, one-size-fits-all workout templates with an adaptive weekly training cycle powered by **Google Gemini API** (structured JSON output). Users set their goals, time budget, and home/gym equipment, log workouts in under 30 seconds, and automatically rebalance their remaining week whenever a session is missed or recovery/sleep drops.

## Tech Stack
### Backend (implemented)
- **Runtime & Framework:** Node.js, Express.js (RESTful API)
- **Database:** MongoDB with Mongoose ODM
- **Authentication & Security:** `bcryptjs` password hashing, JWT (`jsonwebtoken`), `helmet`, `cors`, `express-rate-limit`
- **Validation:** `zod` request validation + centralized error handling
- **AI Integration:** `@google/genai` (Google Gemini API, strictly server-side with structured JSON schemas)

### Frontend (implemented)
- **Framework & Routing:** React 18, Vite, React Router v7
- **HTTP Client:** Axios (JWT interceptor, automatic 401 handling, Vite dev proxy)
- **Design System:** Custom editorial dark CSS (`Barlow Condensed` + `Inter` + `Noto Sans Georgian`), responsive Mobile-First layout, TBC Education footer link
- **Icons:** `lucide-react` (zero emojis)
- **Views:** Landing (`/`), Sign In (`/login`), Register (`/register`), Dashboard (`/dashboard`), Adaptive Plans & CRUD (`/plan`), Quick Log (`/log`), Coaching Insights (`/insights`), Athlete Profile (`/profile`)
- **Deployment Target:** Vercel (`frontend/vercel.json` included for SPA routing)

## Project Structure
```text
FitPluseAi/
├── .gitignore
├── README.md
└── backend/
    ├── .env.example
    ├── package.json
    ├── docs/
    │   └── FitPulseAI.postman_collection.json
    ├── tests/
    │   └── api.test.js
    └── src/
        ├── app.js
        ├── server.js
        ├── config/
        │   ├── db.js
        │   └── env.js
        ├── controllers/
        │   ├── aiController.js
        │   ├── authController.js
        │   ├── logController.js
        │   ├── planController.js
        │   └── profileController.js
        ├── middleware/
        │   ├── auth.js
        │   ├── errorHandler.js
        │   ├── rateLimiter.js
        │   └── validate.js
        ├── models/
        │   ├── ProgressInsight.js
        │   ├── User.js
        │   ├── WorkoutLog.js
        │   └── WorkoutPlan.js
        ├── routes/
        │   ├── aiRoutes.js
        │   ├── authRoutes.js
        │   ├── logRoutes.js
        │   ├── planRoutes.js
        │   └── profileRoutes.js
        ├── services/
        │   └── geminiService.js
        ├── utils/
        │   ├── ApiError.js
        │   ├── asyncHandler.js
        │   └── metrics.js
        └── validators/
            └── schemas.js
```

## Setup & Installation
### Backend
```bash
cd backend
npm install
cp .env.example .env
# Fill in your values inside backend/.env
npm run dev
```

### Frontend
```bash
cd frontend
npm install
cp .env.example .env
# Optional in local dev (Vite proxies /api -> http://localhost:5000).
# Set VITE_API_URL on Vercel to your Render backend URL + /api/v1
npm run dev
```

Run automated tests:
```bash
cd backend
npm test
```

## Required Environment Variables (`backend/.env`)
*(Names only — never commit secret values)*
- `NODE_ENV` — `development` or `production`
- `PORT` — HTTP server port (default `5000`)
- `CLIENT_ORIGIN` — Allowed frontend origin(s), comma-separated
- `MONGODB_URI` — MongoDB Atlas connection string
- `JWT_SECRET` — Secret key for signing JWT tokens (32+ chars in production)
- `JWT_EXPIRES_IN` — JWT expiration window (e.g., `7d`)
- `GEMINI_API_KEY` — Google Gemini API key (backend-only)
- `GEMINI_MODEL` — Gemini model ID (default `gemini-3.5-flash-lite`)

## Database Schema (MongoDB / Mongoose)
- **`User`**: `name`, `email` (unique), `passwordHash`, `role`, `profile` (`goal`, `experienceLevel`, `environment`, `equipment[]`, `availableDays[]`, `sessionDurationMin`, `baselineRecovery`, `mobilityFocus[]`, `injuriesOrLimitations`, `language`)
- **`WorkoutPlan`** *(Main CRUD resource)*: `user` (ref), `title`, `weekStartDate`, `status` (`active|completed|archived`), `source` (`manual|ai_generated|ai_recalculated|ai_next_week`), `goalSnapshot`, `environmentSnapshot`, `summary`, `loadCeiling`, `adaptationNotes[]`, `sessions[]` (embedded with `exercises[]`, `mobilityNotes[]`, `rpeCeiling`, `isActiveRest`, `status`), `previousPlan` (ref), `recalculationHistory[]`
- **`WorkoutLog`**: `user` (ref), `plan` (ref), `sessionId`, `sessionTitle`, `date`, `completionStatus` (`completed|partial|skipped`), `perceivedEffort` (RPE 1–10), `energyLevel` (1–10), `sleepScore` (1–10), `durationMinutes`, `skippedReason`, `notes`, `needsRecalculation` (auto-computed)
- **`ProgressInsight`**: `user` (ref), `periodDays`, `metricsSnapshot`, `headline`, `summary`, `wins[]`, `watchouts[]`, `recommendations[]`, `nextWeekStrategy`, `generatedBy`

## Main API Endpoints
Base URL: `http://localhost:5000`

### Health
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/health` | No | Server, database, and Gemini AI status |

### Authentication
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/v1/auth/register` | No | Register account (`bcrypt` hash + JWT) |
| `POST` | `/api/v1/auth/login` | No | Login with email/password (returns JWT) |
| `GET` | `/api/v1/auth/me` | Yes | Get authenticated user profile |

### User Constraints / Profile
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/v1/profile` | Yes | Get fitness profile & schedule constraints |
| `PUT` | `/api/v1/profile` | Yes | Update goals, equipment, days, duration, language |

### Workout Plans (Full CRUD)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/v1/plans` | Yes | List user's plans (`?status=&page=&limit=`) |
| `GET` | `/api/v1/plans/active` | Yes | Get current active weekly plan |
| `GET` | `/api/v1/plans/:id` | Yes | Get single plan by ID |
| `POST` | `/api/v1/plans` | Yes | Create manual plan |
| `PUT` | `/api/v1/plans/:id` | Yes | Update plan |
| `PATCH` | `/api/v1/plans/:id/sessions/:sessionId` | Yes | Quick-update a single session |
| `DELETE` | `/api/v1/plans/:id` | Yes | Delete a plan |

### Workout Logs (<30s Quick Log + Full CRUD)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/v1/logs` | Yes | List workout logs (`?planId=&status=&from=&to=`) |
| `GET` | `/api/v1/logs/stats` | Yes | Deterministic metrics (`?days=30`) |
| `GET` | `/api/v1/logs/:id` | Yes | Get single log |
| `POST` | `/api/v1/logs` | Yes | Create log (syncs plan session & flags recalculation) |
| `PUT` | `/api/v1/logs/:id` | Yes | Update log |
| `DELETE` | `/api/v1/logs/:id` | Yes | Delete log |

### Gemini AI Adaptive Coach
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/v1/ai/generate-plan` | Yes | Generate structured weekly plan from constraints |
| `POST` | `/api/v1/ai/recalculate-plan` | Yes | Instant recalculation for missed session / low sleep / low energy |
| `POST` | `/api/v1/ai/next-week` | Yes | Smart next-week plan evolved from real logs |
| `POST` | `/api/v1/ai/insights` | Yes | Synthesize coaching insights from recent logs |
| `GET` | `/api/v1/ai/insights` | Yes | List saved progress insights |

## API Testing
Import `backend/docs/FitPulseAI.postman_collection.json` into Postman or Thunder Client.

## Deployment Targets
- **Frontend:** Vercel
- **Backend:** Render (root directory `backend`, start command `npm start`)
- **Database:** MongoDB Atlas
