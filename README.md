# AI-Based Career Roadmap Generator

A complete, functional, full-stack web application built as part of the **Web Development Internship (SIP2912)** at **CodeBind Technologies, Coimbatore**.

The platform helps **undergraduate students, postgraduate students, fresh graduates, working professionals, and research scholars** evaluate their skill gaps, generate personalised 5-phase learning roadmaps, track task completion persistently, practice career-specific interview questions with transparent rule-based scoring, maintain private roadmap history, and export polished PDF documents.

---

## Transparency Notice

This application uses **deterministic rule-based logic** and curated career-skill mappings stored in SQLite for:
- Skill-gap analysis (normalized case-insensitive & alias-aware matching)
- Personalised 5-phase roadmap generation (adapted by user category, stage, existing skills, missing skills, and interests)
- Interview answer evaluation (transparent 10-point rubric: completeness, expected concept coverage, and clarity/structure)

It does **not** claim to use a trained machine-learning model or external generative AI API.

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React.js 18, Vite 6, JavaScript, HTML5, CSS3, React Router DOM, Axios, Recharts, Lucide React |
| **Backend** | Node.js (>= 22.5), Express.js, RESTful APIs, PDFKit |
| **Authentication & Security** | JWT (`jsonwebtoken`), `bcryptjs` password hashing, parameterised SQL queries, ownership checks |
| **Database** | SQLite (built-in `node:sqlite` with `PRAGMA foreign_keys = ON`) |
| **Development Tools** | Visual Studio Code, Git / GitHub, npm |

---

## Project Architecture

Three-layer modular architecture:

1. **Presentation Layer (`client/`)** — React + Vite SPA with reusable components (`Navbar`, `Sidebar`, `DashboardCard`, `SkillCard`, `ProgressBar`, `RoadmapPhase`, `RoadmapTask`, `CareerCard`, `InterviewQuestion`, `LoadingSpinner`, `ErrorMessage`, `ConfirmationDialog`).
2. **Application Layer (`server/`)** — Express.js REST APIs, JWT auth middleware, input validation, skill-gap engine, rule-based roadmap generator, rule-based interview evaluator, and PDFKit export service.
3. **Data Layer (`server/database/`)** — Normalized SQLite relational schema with 11 tables, foreign keys, unique constraints, and indexes.

```
project/
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── server/
│   ├── config/
│   ├── controllers/
│   ├── database/
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   ├── tests/
│   ├── utils/
│   ├── app.js
│   ├── package.json
│   └── server.js
├── .env.example
├── .gitignore
└── README.md
```

---

## SQLite Database Tables (11)

1. `users` — Accounts with unique emails and `bcrypt` password hashes
2. `profiles` — Education level, department, current year, graduation year, category, interests, preferred domain, target career
3. `career_roles` — 17 career roles with domain, description, responsibilities, and recommended learning areas
4. `career_skills` — Required technical and soft skills mapped to each career role
5. `user_skills` — Normalized user-entered technical, soft, and general skills
6. `roadmaps` — Generated roadmaps with skill-gap snapshots, coverage %, and stage metadata
7. `roadmap_phases` — 5 ordered learning phases per roadmap
8. `roadmap_tasks` — Interactive tasks with persisted completion state & timestamps
9. `interview_questions` — 102 seeded career-specific questions across 17 roles (6 per role)
10. `interview_attempts` — Saved practice attempts with overall score, percentage, strengths, and improvements
11. `interview_answers` — Per-question submitted answer, score, matched/missed concepts, and feedback

---

## Prerequisites

- **Node.js v22.5.0 or higher** (verified on `v24.12.0` — uses Node's built-in `node:sqlite`)
- **npm** (`v10+` recommended)

---

## Installation & Setup

### 1. Configure Environment Variables

Copy `.env.example` to `server/.env` and replace `JWT_SECRET` with a strong random secret:

```bash
copy .env.example server\.env
```

> Never commit real `.env` files, passwords, or JWT secrets.

### 2. Install Backend Dependencies & Seed SQLite Database

```bash
cd server
npm install
npm run seed
```

This creates `server/database/career_roadmap.db` and seeds:
- **17 career roles**
- **220 required skill mappings** (technical & soft)
- **102 career-specific interview questions**
- **1 optional demo account** (development mode):
  - **Email:** `demo@careerroadmap.local`
  - **Password:** `Demo@1234`

### 3. Install Frontend Dependencies

```bash
cd ../client
npm install
```

---

## Running the Application

Run both servers in separate terminals:

**Terminal 1 — Backend API (port 5000):**
```bash
cd server
npm start
```
Health check: `http://localhost:5000/api/health`

**Terminal 2 — Frontend Dev Server (port 5173):**
```bash
cd client
npm run dev
```
Open: `http://localhost:5173`

Vite automatically proxies `/api/*` requests to `http://localhost:5000`.

### Production Frontend Build
```bash
cd client
npm run build
```

---

## REST API Endpoints

| Module | Method | Endpoint | Auth | Description |
| --- | --- | --- | --- | --- |
| Health | GET | `/api/health` | Public | Server & SQLite health check |
| Auth | POST | `/api/auth/register` | Public | Register user (bcrypt + duplicate check) |
| Auth | POST | `/api/auth/login` | Public | Login and issue JWT token |
| Auth | GET | `/api/auth/me` | JWT | Verify token and get current user |
| Profile | GET | `/api/profile` | JWT | Get profile, skills, and completion % |
| Profile | POST / PUT | `/api/profile` | JWT | Create or update profile and skills |
| Careers | GET | `/api/careers` | Public | List/filter all 17 career roles |
| Careers | GET | `/api/careers/:id` | Public | Get career details & required skills |
| Skill Gap | POST | `/api/skills/analyze` | JWT | Compute normalized skill-gap analysis |
| Roadmaps | POST | `/api/roadmaps/generate` | JWT | Generate & save 5-phase personalised roadmap |
| Roadmaps | GET | `/api/roadmaps` | JWT | List authenticated user's roadmap history |
| Roadmaps | GET | `/api/roadmaps/:id` | JWT | Get full roadmap, phases & tasks |
| Roadmaps | DELETE | `/api/roadmaps/:id` | JWT | Delete a roadmap owned by the user |
| Tasks | PUT | `/api/tasks/:id/complete` | JWT | Mark task completed & recalculate progress |
| Tasks | PUT | `/api/tasks/:id/pending` | JWT | Mark task pending & recalculate progress |
| Interview | GET | `/api/interview/questions/:careerId` | JWT | Get career-specific interview questions |
| Interview | POST | `/api/interview/submit` | JWT | Submit & evaluate answers (rule-based) |
| Interview | GET | `/api/interview/history` | JWT | List user's past interview attempts |
| Interview | GET | `/api/interview/history/:attemptId` | JWT | View detailed attempt feedback |
| PDF | GET | `/api/roadmaps/:id/pdf` | JWT | Download persisted roadmap as PDF |
| Dashboard | GET | `/api/dashboard/summary` | JWT | Real database-aggregated dashboard stats |

---

## Key Formulas

- **Skill Coverage (%):**
  `(Number of matched required skills / Total required skills) × 100`
- **Overall Roadmap Progress (%):**
  `(Completed Tasks / Total Tasks) × 100`
- **Interview Question Score (out of 10):**
  - Completeness & depth: `0–2` pts
  - Expected concept coverage: `0–6` pts
  - Clarity, structure & reasoning: `0–2` pts

---

## Running Automated Tests

Run the backend end-to-end API integration test suite:

```bash
cd server
npm test
```

### Verified Test Results
- **Frontend production build (`vite build`):** Passed (`dist/` generated in 8.33s, 2086 modules transformed)
- **Backend API & SQLite integration tests (`node tests/api.test.js`):** **17/17 passed, 0 failed**, covering:
  - Health check & SQLite connectivity
  - Unauthenticated access rejection (`401`) on all protected routes
  - User registration with `bcrypt` hashing verification
  - Duplicate email rejection (`409` with exact message `"Account already exists. Please log in."`)
  - Invalid & valid login + `/api/auth/me` session verification
  - 17-role career catalog & detail retrieval
  - Profile creation, update, and normalized duplicate-free skill storage
  - Skill-gap normalization (`js` -> `JavaScript`, `html5` -> `HTML`, `css3` -> `CSS`, whitespace/case) and exact coverage formula
  - Personalised 5-phase roadmap generation incorporating missing skills & user interests
  - Differentiation across different user categories (`Undergraduate student` vs `Research scholar`)
  - Task complete/pending toggling and SQLite persistence across fresh reads
  - Interview questions, empty answer validation (`400`), rule-based evaluation & history persistence
  - PDF export binary integrity (`%PDF-` header, attachment disposition, non-empty output)
  - Dashboard real SQLite aggregation
  - Cross-user authorization isolation (User B receives `404` for User A's roadmaps, tasks, PDFs, deletes, and interview results)
  - Seeded demo user login verification

---

## Future Enhancements (Not Implemented)

The following items are documented as future roadmap ideas and are **not** presented as currently implemented features:

- Machine-learning-based career recommendations trained on historical outcome datasets
- AI conversational career guidance chatbot
- Automated resume parsing and skill extraction
- Real-time job market analysis and trending skill tracking
- Personalised external learning resource and course recommendations
- Job and internship matching based on completed roadmaps
- Predictive career readiness scoring model

---

## Known Limitations

- Node.js prints an `ExperimentalWarning: SQLite is an experimental feature` notice when using the built-in `node:sqlite` module on Node.js 22/24. This does not affect functionality.
- Interview evaluation and roadmap generation rely on transparent, curated rule-based mappings and keyword/stem matching rather than an external LLM.
