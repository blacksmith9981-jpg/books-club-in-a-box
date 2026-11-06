# API Contract (Draft)

This contract is finalized before frontend/backend integration. API base path: `/api`.

| Area | Planned endpoints |
| --- | --- |
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` |
| Books | `GET /books`, `GET /books/:id`, `GET /books/search?q=` |
| Clubs | `GET/POST /clubs`, `GET /clubs/:id`, `POST /clubs/:id/join` |
| Discussions | `GET/POST /clubs/:id/discussions`, `POST /discussions/:id/comments` |
| Reviews | `GET/POST /books/:id/reviews` |
| Recommendations | `POST /recommendations`, `GET /recommendations` |
| Reading list | `GET/POST /reading-list`, `DELETE /reading-list/:bookId` |
| Profile | `GET/PATCH /profile` |

All authenticated endpoints will require an HTTP-only cookie session. Error shapes, pagination, validation schemas, and exact response payloads will be added before integration.
