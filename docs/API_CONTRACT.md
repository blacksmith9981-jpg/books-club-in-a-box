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

## Conventions (implementation target, not live endpoints)

- JSON requests and responses. Success: `{ data: resource }`. Lists: `{ data: [], page: { nextCursor: string|null } }`.
- Lists accept `limit` (default 20, maximum 50) and opaque `cursor`; use deterministic ID tie-breaks with sort timestamps.
- IDs are server-generated UUID strings; dates are ISO 8601 UTC. The server derives user identity from the session, never a supplied userId.
- Errors: `{ error: { code, message, fields?: { fieldName: message } } }`.
- Statuses: 400 validation, 401 session required, 403 membership/ownership denied, 404 missing resource, 409 duplicate email, 429 rate limit, 503 unavailable dependency. Unexpected errors return generic 500 messages without internals.
- Trim human text; reject blank required fields. Do not trim or silently truncate passwords. Reject oversized values. Do not accept unknown writable fields.

## Resource shapes

- User: `{ id, username, bio, interests: string[], avatarUrl: string|null }`. Email is returned only in the current-user/profile response. No password hash or session token in JSON.
- Book: `{ id, title, authors: string[], genre, description, coverUrl: string|null, googleBooksId: string|null }`. Adapt current frontend singular author for display.
- Club: `{ id, name, description, ownerId, currentBook: Book|null, memberCount, isMember, createdAt }`.
- Discussion: `{ id, clubId, author: User, body, commentCount, createdAt }`.
- Comment: `{ id, discussionId, author: User, body, createdAt }`.
- Review: `{ id, bookId, author: User, rating, body, createdAt, updatedAt }`.
- Recommendation: `{ id, book: Book, author: User, message, createdAt, updatedAt }`.
- ReadingListEntry: `{ book: Book, addedAt }`.

## Endpoint behavior

| Endpoint | Access / request | Response |
| --- | --- | --- |
| POST /auth/register | Public; username 2–40, valid email ≤254, password 12–128 characters | 201 current User; creates session; normalized email uniqueness enforced in DB |
| POST /auth/login | Public; email/password | 200 current User + rotated session; generic invalid-credentials error |
| POST /auth/logout | Current session; idempotent | 204; invalidates session and clears cookie |
| GET /auth/me | Session | 200 current User; otherwise 401 |
| GET /books | Public; pagination, optional genre | Book list |
| GET /books/search | Public; q 1–200, pagination | Book list; local persisted search first; external import failure must not hide local results |
| GET /books/:id | Public | Book or 404 |
| GET /clubs | Public; pagination and optional q | Club list |
| POST /clubs | Session; name 1–80, description 1–1000, optional bookId | 201 Club; creator membership in the same transaction |
| GET /clubs/:id | Public metadata | Club; isMember based on session |
| POST /clubs/:id/join | Session; empty body | 200 membership; duplicate join is idempotent |
| DELETE /clubs/:id/membership | Session | 204; owner cannot leave without ownership transfer (409); posts retained |
| GET /clubs/:id/discussions | Club member | Discussion list |
| POST /clubs/:id/discussions | Club member; body 1–2000 | 201 Discussion |
| GET /discussions/:id/comments | Parent club member | Comment list |
| POST /discussions/:id/comments | Parent club member; body 1–1000 | 201 Comment |
| GET /books/:id/reviews | Public | Review list |
| POST /books/:id/reviews | Session; rating integer 1–5, body 1–2000 | 201 new or 200 updated own Review; one per user/book |
| GET /recommendations | Public community feed; optional mine=true requires session | Recommendation list |
| POST /recommendations | Session; bookId, optional message ≤500 | 201 new or 200 updated own recommendation |
| GET /reading-list | Session; own entries only | ReadingListEntry list |
| POST /reading-list | Session; bookId | 201 new or 200 existing entry |
| DELETE /reading-list/:bookId | Session; own entry only | 204 even if already absent |
| GET /profile | Session | Current User including own email |
| PATCH /profile | Session; username 2–40, bio ≤500, interests ≤10 strings of 1–40 characters | Updated User; omitted fields unchanged |

## Authentication and transport boundary

Use an opaque random session identifier in an HTTP-only cookie; store only its digest server-side. Production cookies must be Secure, SameSite=Lax, Path=/, without a Domain attribute. Check expiration and revocation on every protected request. Rotate on login; invalidate on logout. Never put credentials in localStorage.

Plan same-origin frontend/API routing. Validate Origin on unsafe methods and require a session-bound CSRF token (obtained from GET /auth/csrf) for authenticated mutations. Registration/login require an allowed Origin and JSON content type. Restrict CORS to explicit origins if separate development servers are used. Apply bounded request bodies and auth rate limits. Select and verify the password-hashing implementation during the auth task.

## Integration acceptance checks

1. Duplicate normalized emails and concurrent duplicate registration produce 409; passwords never appear in responses/logs.
2. Missing/expired/revoked sessions fail protected actions. Logout invalidates the server session.
3. Nonmembers cannot read or write club discussions/comments, including guessed IDs.
4. Concurrent joins, shelf additions, reviews and recommendations respect unique constraints.
5. A second account cannot read another reading list or edit another profile/review.
6. Missing records return 404; invalid fields return 400; dependency outages return controlled errors.
7. Reviews and discussions persist through logout/login and process restarts.
8. Frontend shows loading, empty and recoverable error states, and never silently falls back to local demo writes after an API failure.
