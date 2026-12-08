# TaskFlow

A full-stack project and task management application built with TypeScript, React, Express, Prisma, and PostgreSQL. TaskFlow includes JWT authentication, project ownership, task filtering, dashboard analytics, and a Kanban workflow board.

## Tech Stack

### Frontend
- **Framework:** React + TypeScript + Vite
- **Routing:** React Router (`AppRouter` with `ProtectedRoute`)
- **Styling:** Tailwind CSS
- **Testing:** Vitest & Playwright (E2E)

### Backend
- **Runtime & Framework:** Node.js + Express + TypeScript
- **ORM & Database:** Prisma + PostgreSQL
- **Authentication:** JSON Web Tokens (JWT) & bcrypt password hashing
- **Testing:** Vitest + Supertest

### Tooling & Automation
- **CI Pipeline:** GitHub Actions (`.github/workflows/ci.yml`) for Prisma schema sync, type-checking, tests, and production builds
- **Containerization:** Docker (`backend/Dockerfile`)

---

## Project Structure

```text
taskflow/
├── .github/
│   └── workflows/
│       └── ci.yml          # GitHub Actions CI workflow
├── backend/
│   ├── prisma/             # Prisma schema and migrations
│   ├── src/                # Express routes, controllers, middleware, services
│   ├── tests/              # Vitest + Supertest integration tests
│   ├── Dockerfile          # Backend container definition
│   └── package.json
└── frontend/
    ├── e2e/                # Playwright end-to-end tests
    ├── src/                # React pages, components, API client, auth context
    └── package.json