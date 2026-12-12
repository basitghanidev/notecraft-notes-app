# NoteCraft — Full-Stack Notes Application

![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/React.js-18-61DAFB?logo=react&logoColor=black)
![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?logo=mysql&logoColor=white)
![Pino](https://img.shields.io/badge/Logger-Pino-687634)
![Mocha](https://img.shields.io/badge/Backend%20Tests-Mocha%20%2B%20Chai-8D6748)
![Jest](https://img.shields.io/badge/Frontend%20Tests-Jest-C21325?logo=jest&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Real--Time-Socket.IO-010101?logo=socket.io)
![SonarQube](https://img.shields.io/badge/Code%20Quality-SonarQube-4E9BCD?logo=sonarqube)

## Project Overview

**NoteCraft** is a full-stack web application that enables authenticated users to create, edit, organize, search, export, import, and delete rich-text notes. It integrates **JWT user authentication** for strict per-user privacy, **MySQL** relational persistence, structured application & HTTP logging using **Pino Logger**, centralized **global exception handling**, real-time updates via **Socket.IO**, unit & integration testing with **Mocha/Chai** (backend) and **Jest** (frontend), **SonarQube** static analysis, and **Git** feature-branch version control.

---

## Technology Stack

| Requirement | Implementation |
| --- | --- |
| **Node.js Backend** | Express.js REST API, layered architecture (`routes` -> `controllers` -> `services` -> `repositories`), JWT auth (`jsonwebtoken`, `bcryptjs`), `sanitize-html`, Helmet, CORS, Rate Limiting |
| **React.js Frontend** | React 18, React Router v7, Vite, Axios, DOMPurify, Lucide Icons, custom rich-text editor |
| **MySQL Database** | `mysql2/promise` connection pool, normalized schema (`users`, `notes`, `activity_logs`), automated schema initializer |
| **Pino Logger** | `pino`, `pino-http`, `pino-pretty` for structured JSON application logs, HTTP request/response logs, DB query timing, error logs, and secret redaction |
| **Mocha / Chai** | Backend unit & integration tests using Mocha, Chai, Sinon, Supertest, and `c8` LCOV coverage across controllers, services, middleware, and data access layers |
| **Jest** | Frontend unit tests using Jest, Babel-Jest, React Testing Library, and `@testing-library/jest-dom` |
| **SonarQube** | [sonar-project.properties](sonar-project.properties), ESLint JSON reports, LCOV coverage ingestion, Dockerized SonarQube Community server, and GitHub Actions CI |
| **Git** | Structured branching & merging workflow (`main`, `develop`, `feat/*`, `docs/*`) |
| **Additional Features** | Socket.IO real-time note updates, JSON/Markdown export & JSON import, search & multi-criteria filtering |

---

## Architecture Overview

```mermaid
flowchart LR
  UI["React.js Frontend (Vite + Rich Text Editor)"] -->|REST / JWT| API["Express.js Backend"]
  UI <-->|WebSocket / JWT| WS["Socket.IO Server"]
  API --> MW["Pino HTTP Logger + Auth + Global Error Middleware"]
  MW --> CTRL["Controllers (Auth / Notes)"]
  CTRL --> SVC["Services (Sanitization / Business Logic)"]
  SVC --> REPO["MySQL Repositories (mysql2/promise)"]
  REPO --> DB[("MySQL 8.0 (users, notes, activity_logs)")]
```

---

## Key Features

### 1. User Authentication & Authorization
- Users can **sign up**, **log in**, **update display profile**, and **log out**.
- Passwords are hashed with `bcryptjs` and sessions are secured via **JWT Bearer tokens**.
- Every note query and mutation is strictly scoped by `user_id` from the verified token.

### 2. Rich-Text Note Management
- Create, edit, pin/unpin, color-code, categorize, tag, cycle status (`active`, `completed`, `archived`), and delete notes.
- Custom **Rich Text Editor** toolbar supports Bold, Italic, Underline, Strikethrough, Heading 1, Heading 2, Bullet List, Numbered List, Blockquote, Code Block, and Clear Formatting.
- HTML content is sanitized on both server (`sanitize-html`) and client (`DOMPurify`) to prevent XSS.

### 3. Application Logging with Pino Logger
- **HTTP Request/Response Logging** (`pino-http`): Assigns a unique `x-request-id` and records HTTP method, URL, status code, response duration, and authenticated `userId`.
- **Event & Activity Logging**: Logs user registrations, logins, logouts, profile updates, note CRUD actions, imports, and database pool status.
- **Security Redaction**: Automatically redacts `req.headers.authorization`, `req.headers.cookie`, `password`, `password_hash`, and `token` fields.

Sample Pino structured log output:
```json
{
  "level": 30,
  "time": "2026-12-12T10:15:30.124Z",
  "service": "notes-app-backend",
  "userId": "c1f8a2b4-...",
  "noteId": "9a4d3f12-...",
  "msg": "Note created"
}
```

### 4. Global Exception Handling
- Custom operational error hierarchy in [backend/src/errors/AppError.js](backend/src/errors/AppError.js): `BadRequestError` (400), `UnauthorizedError` (401), `ForbiddenError` (403), `NotFoundError` (404), `ConflictError` (409).
- Centralized middleware in [backend/src/middleware/errorMiddleware.js](backend/src/middleware/errorMiddleware.js) catches unmatched routes, operational errors, malformed JSON (`entity.parse.failed`), and MySQL duplicate-key errors (`ER_DUP_ENTRY`), logs them via Pino, and returns consistent JSON error responses without leaking production stack traces.

### 5. Additional Features (Real-Time, Export/Import, Search & Filter)
- **Real-Time Updates (Socket.IO)**: Broadcasts `note:created`, `note:updated`, `note:deleted`, and `notes:imported` events to the authenticated user's active sessions.
- **Export / Import**: Export all notes as `.json` or `.md` (Markdown), and batch-import `.json` note files.
- **Search & Filter**: Filter by text query (title, plain text, category), category, status, pinned state, and sort order (`updated_at`, `created_at`, `title`).

---

## Application Screens

| Screen / Modal | Components | Operations |
| --- | --- | --- |
| **1. Sign Up / Log In (`/auth`)** | Sign-up form, Log-in form, mode tabs, error alerts | Registers new accounts, authenticates existing users, stores JWT, redirects to `/dashboard` |
| **2. Dashboard (`/dashboard`)** | Summary cards, search/filter bar, note cards grid, New Note button, Export/Import buttons, Live Sync indicator | Fetches user-specific notes, filters/sorts in real time, navigates to Note Editor or User Profile |
| **3. Note Editor (Modal)** | Title, Category, Status, Tags, Card Color picker, Pin toggle, Rich-Text Editor, Save & Cancel buttons | Creates new notes or edits existing notes, saves to MySQL backend, returns to Dashboard on save/cancel |
| **4. User Profile (Modal)** | User avatar, name, email, member-since date, note stats, display-name editor, recent activity list, Logout button | Displays account & activity details, updates profile, logs user out and clears session |

---

## Database Schema (MySQL)

Defined in [backend/sql/schema.sql](backend/sql/schema.sql):

- **`users`**: `id` (`CHAR(36)` PK), `name`, `email` (`UNIQUE`), `password_hash`, `avatar_color`, `created_at`, `updated_at`
- **`notes`**: `id` (`CHAR(36)` PK), `user_id` (`FK -> users.id ON DELETE CASCADE`), `title`, `content` (`LONGTEXT`), `plain_text` (`TEXT`), `category`, `tags` (`JSON`), `color`, `status` (`ENUM('active','completed','archived')`), `is_pinned` (`TINYINT(1)`), `created_at`, `updated_at`
- **`activity_logs`**: `id` (`BIGINT UNSIGNED AUTO_INCREMENT` PK), `user_id` (`FK -> users.id ON DELETE SET NULL`), `action`, `entity_type`, `entity_id`, `metadata` (`JSON`), `ip_address`, `created_at`

---

## Project Structure

```text
.
├── .github/workflows/ci.yml           # CI pipeline: Mocha/Chai, Jest, ESLint, Vite build, SonarQube
├── backend/
│   ├── sql/schema.sql                 # MySQL database schema
│   ├── src/
│   │   ├── config/                    # env.js, logger.js (Pino), database.js (MySQL pool)
│   │   ├── controllers/               # authController.js, noteController.js
│   │   ├── db/initDb.js               # Schema bootstrap script
│   │   ├── errors/AppError.js         # Custom error classes
│   │   ├── middleware/                # requestLogger.js, authMiddleware.js, errorMiddleware.js
│   │   ├── realtime/socketServer.js   # Authenticated Socket.IO server
│   │   ├── repositories/              # userRepository.js, noteRepository.js, activityRepository.js
│   │   ├── routes/                    # authRoutes.js, noteRoutes.js, healthRoutes.js
│   │   ├── services/                  # authService.js, noteService.js
│   │   ├── app.js                     # Express application
│   │   └── server.js                  # HTTP + Socket.IO entrypoint & graceful shutdown
│   ├── tests/                         # Mocha + Chai + Sinon + Supertest unit & integration tests
│   ├── Dockerfile
│   ├── eslint.config.js
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── __tests__/                 # Jest + React Testing Library test suites
│   │   ├── components/                # RichTextEditor, NoteCard, NoteEditorModal, ProfileModal
│   │   ├── config/env.js
│   │   ├── context/AuthContext.jsx
│   │   ├── pages/                     # AuthPage.jsx, DashboardPage.jsx
│   │   ├── services/                  # apiClient.js, notesApi.js
│   │   ├── utils/logger.js
│   │   ├── App.jsx
│   │   └── styles.css
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── babel.config.cjs
│   ├── jest.config.cjs
│   ├── eslint.config.js
│   ├── vite.config.js
│   └── package.json
├── docs/sonarqube-rules.md            # SonarQube quality rules & scanner guide
├── docker-compose.yml                 # MySQL 8.0 + Backend + Frontend + SonarQube
├── sonar-project.properties           # SonarQube scanner & LCOV/ESLint report paths
├── package.json                       # Root workspace helper scripts
└── README.md
```

---

## Setup & Installation

### Option 1: Local Development (Node.js + MySQL)

1. **Install dependencies for both backend and frontend**:
   ```bash
   npm run install:all
   ```
2. **Configure environment files**:
   - Copy `backend/.env.example` to `backend/.env` and set your MySQL credentials (`DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`) and `JWT_SECRET`.
   - Copy `frontend/.env.example` to `frontend/.env`.
3. **Initialize MySQL database & tables**:
   ```bash
   npm run db:init
   ```
4. **Start backend & frontend servers** (in separate terminals):
   ```bash
   npm run dev:backend
   npm run dev:frontend
   ```
   - Backend API & Socket.IO: `http://localhost:5000`
   - React Frontend: `http://localhost:5173`

### Option 2: Docker Compose (MySQL + Backend + Frontend + SonarQube)

```bash
docker compose up --build -d
```

- **Frontend**: `http://localhost:5173`
- **Backend Health Check**: `http://localhost:5000/api/health`
- **MySQL 8.0**: `localhost:3306`
- **SonarQube**: `http://localhost:9000`

---

## REST API Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server & MySQL health status |
| `POST` | `/api/auth/register` | Public | Register a new user & return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user & return JWT |
| `POST` | `/api/auth/logout` | Bearer | Log user out & record audit entry |
| `GET` | `/api/auth/me` | Bearer | Get profile, note stats, and recent activity |
| `PATCH` | `/api/auth/profile` | Bearer | Update user name or avatar color |
| `GET` | `/api/notes` | Bearer | List user notes (`search`, `category`, `status`, `pinned`, `tag`, `sortBy`, `sortOrder`) |
| `POST` | `/api/notes` | Bearer | Create a rich-text note |
| `GET` | `/api/notes/:id` | Bearer | Fetch a single user-owned note |
| `PUT` / `PATCH` | `/api/notes/:id` | Bearer | Update a user-owned note |
| `DELETE` | `/api/notes/:id` | Bearer | Delete a user-owned note |
| `GET` | `/api/notes/export?format=json\|markdown` | Bearer | Export user notes as JSON or Markdown |
| `POST` | `/api/notes/import` | Bearer | Import notes from JSON array |

---

## Unit & Integration Testing

### Run All Tests
```bash
npm test
```

### Run Tests with LCOV Coverage Reports
```bash
npm run test:coverage
```

- **Backend (`Mocha` + `Chai` + `Sinon` + `Supertest`)**:
  - **Controllers & Routes**: [api.test.js](backend/tests/integration/api.test.js), [controllersAndServicesExtended.test.js](backend/tests/unit/controllersAndServicesExtended.test.js)
  - **Services**: [authService.test.js](backend/tests/unit/authService.test.js), [noteService.test.js](backend/tests/unit/noteService.test.js)
  - **Data Access Layer (Repositories)**: [repositories.test.js](backend/tests/unit/repositories.test.js), [repositoriesExtended.test.js](backend/tests/unit/repositoriesExtended.test.js)
  - **Middleware**: [middleware.test.js](backend/tests/unit/middleware.test.js)
- **Frontend (`Jest` + `React Testing Library`)**:
  - [AuthPage.test.jsx](frontend/src/__tests__/AuthPage.test.jsx)
  - [DashboardPage.test.jsx](frontend/src/__tests__/DashboardPage.test.jsx)
  - [NoteEditorModal.test.jsx](frontend/src/__tests__/NoteEditorModal.test.jsx)
  - [NoteCard.test.jsx](frontend/src/__tests__/NoteCard.test.jsx)
  - [RichTextEditor.test.jsx](frontend/src/__tests__/RichTextEditor.test.jsx)
  - [ProfileModal.test.jsx](frontend/src/__tests__/ProfileModal.test.jsx)
  - [AuthContext.test.jsx](frontend/src/__tests__/AuthContext.test.jsx)

---

## SonarQube & Code Quality

Static code quality is enforced with **ESLint** (`backend/eslint.config.js`, `frontend/eslint.config.js`) and **SonarQube** ([sonar-project.properties](sonar-project.properties)):

```bash
# Run ESLint across backend and frontend
npm run lint

# Generate ESLint JSON reports + LCOV coverage for SonarQube
npm run lint:report --prefix backend
npm run lint:report --prefix frontend
npm run test:coverage

# Execute SonarQube scanner (requires local or hosted SonarQube server)
sonar-scanner -Dsonar.host.url=http://localhost:9000 -Dsonar.token=<YOUR_SONAR_TOKEN>
```

See [docs/sonarqube-rules.md](docs/sonarqube-rules.md) for rule details and local Docker SonarQube instructions.

---

## Git Version Control Workflow

The repository uses structured feature branching and `--no-ff` merges:

- `main`: Production-ready release branch
- `develop`: Integration branch
- `feat/backend-api`: Express API, MySQL repositories, Pino logger, Socket.IO, Mocha/Chai tests
- `feat/frontend-ui`: React UI, rich-text editor, Profile modal, Jest tests
- `feat/sonarqube-devops`: SonarQube config, Dockerfiles, Docker Compose, GitHub Actions CI
- `feat/testing-coverage`: Expanded controller, repository, and context unit tests
- `docs/readme`: Project documentation & README
