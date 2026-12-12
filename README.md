# NoteCraft — Full-Stack Rich-Text Notes Application

A full-stack **Node.js + Express + MySQL + React.js** notes management application featuring JWT authentication, rich-text editing, structured **Pino** application & HTTP logging, global exception handling, **Socket.IO** real-time updates, JSON/Markdown export & import, **Mocha/Chai** backend testing, **Jest** frontend testing, and **SonarQube** static code quality analysis.

---

## Table of Contents

- [Technology Stack](#technology-stack)
- [Key Features](#key-features)
- [Application Screens](#application-screens)
- [Project Structure](#project-structure)
- [Database Schema](#database-schema)
- [Getting Started](#getting-started)
  - [Option 1: Local Development (Node.js + MySQL)](#option-1-local-development-nodejs--mysql)
  - [Option 2: Docker Compose (Full Stack + MySQL + SonarQube)](#option-2-docker-compose-full-stack--mysql--sonarqube)
- [REST API Reference](#rest-api-reference)
- [Logging & Exception Handling](#logging--exception-handling)
- [Unit & Integration Testing](#unit--integration-testing)
- [SonarQube & Code Quality](#sonarqube--code-quality)
- [Git Branching Strategy](#git-branching-strategy)

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Backend** | Node.js, Express.js, MySQL (`mysql2/promise`), JWT (`jsonwebtoken`), `bcryptjs`, `sanitize-html`, Helmet, CORS, Express Rate Limit |
| **Frontend** | React 18, React Router v7, Vite, Axios, DOMPurify, Lucide React |
| **Real-Time** | Socket.IO (`socket.io` + `socket.io-client`) with JWT handshake authentication |
| **Logging** | Pino (`pino`, `pino-http`, `pino-pretty`) with sensitive-field redaction |
| **Testing** | Mocha, Chai, Sinon, Supertest, `c8` (backend) · Jest, React Testing Library, `@testing-library/jest-dom` (frontend) |
| **Code Quality** | SonarQube (`sonar-project.properties`), ESLint v9, GitHub Actions CI |
| **Version Control** | Git (`main`, `develop`, `feat/*`, `docs/*` workflow) |

---

## Key Features

- **User Authentication & Authorization**: Sign up, log in, log out, and profile updates protected with bcrypt password hashing and Bearer JWT tokens. Each user only accesses their own notes.
- **Rich-Text Note Management**: Create, edit, pin, categorize, tag, color-code, change status (`active`, `completed`, `archived`), and delete notes with a custom rich-text toolbar (Bold, Italic, Underline, Strikethrough, H1/H2, Lists, Blockquote, Code Block, Clear Formatting) and XSS HTML sanitization on both client and server.
- **Search & Filter**: Filter notes by search text (title, content, category), category, status, pinned state, and sort order (`updated_at`, `created_at`, `title`).
- **Real-Time Sync (Socket.IO)**: Live updates across browser tabs/sessions for `note:created`, `note:updated`, `note:deleted`, and `notes:imported`.
- **Export & Import**: Download all notes as `.json` or `.md` (Markdown) files and batch-import `.json` backups.
- **Pino Application & HTTP Logging**: Structured JSON logging for HTTP requests/responses (`pino-http`), SQL query timings, authentication events, note CRUD actions, and unhandled exceptions, with automatic redaction of passwords and Authorization headers.
- **Global Exception Handling**: Custom `AppError` hierarchy (`BadRequestError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`) handled centrally in `errorMiddleware.js`.
- **Activity Audit Log**: MySQL `activity_logs` table tracks registration, login, logout, profile updates, and note operations.

---

## Application Screens

1. **Sign Up / Log In (`/auth`)**
   - Mode tabs to toggle between Log In and Sign Up.
   - Inline validation, server error banners, and automatic redirect to `/dashboard` after authentication.
2. **Dashboard (`/dashboard`)**
   - Top bar with live Socket.IO sync indicator, JSON/Markdown export, JSON import, **New Note** button, and User Profile button.
   - Summary cards (Total, Pinned, Active, Completed) and search/filter controls.
   - Responsive grid of color-coded rich-text note cards with Pin, Status Cycle, Edit, and Delete controls.
3. **Note Editor Modal**
   - Title, Category, Status, Tags, Card Color swatches, Pin toggle, Rich-Text Editor, and **Save** / **Cancel** actions.
4. **User Profile Modal**
   - Displays user avatar, name, email, registration date, live note statistics, editable display name, recent activity log, and **Log Out** button.

---

## Project Structure

```text
.
├── .github/workflows/ci.yml        # GitHub Actions CI (Mocha, Jest, ESLint, Vite, SonarQube)
├── backend/
│   ├── sql/schema.sql              # MySQL database & table definitions
│   ├── src/
│   │   ├── config/                 # env.js, logger.js (Pino), database.js (MySQL pool)
│   │   ├── controllers/            # authController.js, noteController.js
│   │   ├── db/initDb.js            # Automated schema initializer
│   │   ├── errors/AppError.js      # Custom operational error classes
│   │   ├── middleware/             # requestLogger.js, authMiddleware.js, errorMiddleware.js
│   │   ├── realtime/socketServer.js# Authenticated Socket.IO server
│   │   ├── repositories/           # userRepository.js, noteRepository.js, activityRepository.js
│   │   ├── routes/                 # authRoutes.js, noteRoutes.js, healthRoutes.js
│   │   ├── services/               # authService.js, noteService.js
│   │   ├── app.js                  # Express app setup
│   │   └── server.js               # HTTP + Socket.IO server bootstrap & graceful shutdown
│   ├── tests/                      # Mocha + Chai + Sinon + Supertest unit & integration tests
│   ├── Dockerfile
│   ├── eslint.config.js
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── __tests__/              # Jest + React Testing Library test suites
│   │   ├── components/             # RichTextEditor, NoteCard, NoteEditorModal, ProfileModal
│   │   ├── config/env.js
│   │   ├── context/AuthContext.jsx
│   │   ├── pages/                  # AuthPage.jsx, DashboardPage.jsx
│   │   ├── services/               # apiClient.js, notesApi.js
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
├── docs/sonarqube-rules.md
├── docker-compose.yml
├── sonar-project.properties
├── package.json
└── README.md
```

---

## Database Schema

Defined in [backend/sql/schema.sql](backend/sql/schema.sql):

- **`users`**: `id` (`CHAR(36)` PK), `name`, `email` (`UNIQUE`), `password_hash`, `avatar_color`, `created_at`, `updated_at`
- **`notes`**: `id` (`CHAR(36)` PK), `user_id` (`FK -> users.id ON DELETE CASCADE`), `title`, `content` (`LONGTEXT`), `plain_text` (`TEXT`), `category`, `tags` (`JSON`), `color`, `status` (`ENUM('active','completed','archived')`), `is_pinned`, `created_at`, `updated_at`
- **`activity_logs`**: `id` (`BIGINT UNSIGNED AUTO_INCREMENT` PK), `user_id` (`FK -> users.id ON DELETE SET NULL`), `action`, `entity_type`, `entity_id`, `metadata` (`JSON`), `ip_address`, `created_at`

---

## Getting Started

### Option 1: Local Development (Node.js + MySQL)

1. **Install dependencies**:
   ```bash
   npm run install:all
   ```
2. **Configure environment files**:
   - Copy `backend/.env.example` to `backend/.env` and update MySQL credentials & `JWT_SECRET`.
   - Copy `frontend/.env.example` to `frontend/.env`.
3. **Initialize MySQL database and tables**:
   ```bash
   npm run db:init
   ```
4. **Start backend & frontend servers** (in two terminals):
   ```bash
   npm run dev:backend
   npm run dev:frontend
   ```
   - Backend API & Socket.IO: `http://localhost:5000`
   - React Frontend: `http://localhost:5173`

### Option 2: Docker Compose (Full Stack + MySQL + SonarQube)

```bash
docker compose up --build -d
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api/health`
- MySQL 8.0: `localhost:3306`
- SonarQube Community Edition: `http://localhost:9000`

---

## REST API Reference

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Service & MySQL connectivity check |
| `POST` | `/api/auth/register` | Public | Register user & return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user & return JWT |
| `POST` | `/api/auth/logout` | Bearer | Record logout activity |
| `GET` | `/api/auth/me` | Bearer | Fetch current user, note stats, and recent activity |
| `PATCH` | `/api/auth/profile` | Bearer | Update user display name or avatar color |
| `GET` | `/api/notes` | Bearer | List user notes (`search`, `category`, `status`, `pinned`, `tag`, `sortBy`, `sortOrder`) |
| `POST` | `/api/notes` | Bearer | Create a new rich-text note |
| `GET` | `/api/notes/:id` | Bearer | Fetch a single user-owned note |
| `PUT` / `PATCH` | `/api/notes/:id` | Bearer | Update a user-owned note |
| `DELETE` | `/api/notes/:id` | Bearer | Delete a user-owned note |
| `GET` | `/api/notes/export?format=json\|markdown` | Bearer | Export all notes as JSON or Markdown |
| `POST` | `/api/notes/import` | Bearer | Batch-import notes from JSON |

---

## Logging & Exception Handling

- **Pino Logger (`backend/src/config/logger.js`)**: Outputs structured ISO-timestamped JSON logs (and human-readable formatting via `pino-pretty` when `LOG_PRETTY=true` in development) with redaction on `req.headers.authorization`, `req.headers.cookie`, `password`, and `token`.
- **HTTP Logging (`backend/src/middleware/requestLogger.js`)**: Assigns a unique request ID (`x-request-id` or UUID) and logs method, URL, status code, response duration, and `userId`.
- **Global Error Handler (`backend/src/middleware/errorMiddleware.js`)**: Catches 404 routes, operational `AppError` subclasses, malformed JSON (`entity.parse.failed`), MySQL duplicate keys (`ER_DUP_ENTRY`), and unexpected errors, logging full details via Pino while returning sanitized JSON responses.

---

## Unit & Integration Testing

Run all backend and frontend tests:

```bash
npm test
```

Run with LCOV coverage reports (for SonarQube):

```bash
npm run test:coverage
```

- **Backend (`Mocha` + `Chai` + `Sinon` + `Supertest`)**: Unit tests for repositories, services, JWT/error middleware, and integration tests for Express controllers & routes.
- **Frontend (`Jest` + `React Testing Library`)**: Component and page tests covering `AuthPage`, `DashboardPage`, `NoteEditorModal`, `NoteCard`, and `RichTextEditor`.

---

## SonarQube & Code Quality

Run ESLint across both packages:

```bash
npm run lint
```

Generate ESLint JSON reports and run SonarScanner (see [docs/sonarqube-rules.md](docs/sonarqube-rules.md)):

```bash
npm run lint:report --prefix backend
npm run lint:report --prefix frontend
npm run test:coverage
sonar-scanner -Dsonar.host.url=http://localhost:9000 -Dsonar.token=<YOUR_SONAR_TOKEN>
```

---

## Git Branching Strategy

This repository follows a clean feature-branch workflow:

- `main`: Production-ready releases
- `develop`: Integration branch for completed features
- `feat/backend-api`: Backend API, MySQL schema/repositories, Pino, Socket.IO, Mocha/Chai tests
- `feat/frontend-ui`: React UI, Rich Text Editor, Profile modal, Jest tests
- `feat/sonarqube-devops`: SonarQube configuration, Dockerfiles, Docker Compose, CI workflow
- `docs/readme`: Comprehensive project documentation
