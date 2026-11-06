# Project Plan

## Phase 1 — Foundation
- Create durable project documentation and a React/Vite frontend foundation.
- Acceptance: documented workflow; app starts locally; baseline design tokens and routing exist.

## Phase 2 — Editorial frontend with mock data
- Build responsive book discovery, search, club, discussion, review, recommendation, reading-list, and profile experiences.
- Acceptance: all required user flows can be demonstrated with realistic local mock data and keyboard-accessible navigation.

## Phase 3 — Backend and data model
- Build Express modules, Prisma schema, PostgreSQL integration, secure password hashing, and HTTP-only session authentication.
- Acceptance: API contract implemented; duplicate email rejection; persisted core entities.

## Phase 4 — Integration
- Replace mock data with API calls and add loading, empty, and error states.
- Acceptance: authenticated user flows persist through logout/login.

## Phase 5 — Quality
- Add unit/API/browser-feasible tests; security, accessibility, performance, and compatibility checks.
- Acceptance: verified results recorded honestly; targets assessed, not assumed.

## Phase 6 — Deployment
- Configure zero-cost Vercel and Neon only with explicit approval; document environment setup.
- Acceptance: deployment and availability limitations documented; no paid-only provider reliance.
