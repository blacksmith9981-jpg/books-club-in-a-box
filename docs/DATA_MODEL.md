# Data model — implementation target

No database has been created or migrated. This is the relational design for the Prisma/PostgreSQL implementation.

| Table | Core columns | Constraints / indexes |
| --- | --- | --- |
| User | id, normalizedEmail, username, passwordHash, bio, interests, avatarUrl, createdAt, updatedAt | Unique normalizedEmail |
| Session | id, tokenDigest, userId, expiresAt, createdAt | Unique tokenDigest; userId and expiresAt indexes; cascade only session cleanup on user removal |
| Book | id, googleBooksId?, title, authors[], genre, description, coverUrl?, createdAt | Unique nullable googleBooksId; genre index; indexed search strategy to be measured |
| Club | id, ownerId, name, description, currentBookId?, createdAt | ownerId; createdAt/id pagination index |
| Membership | clubId, userId, joinedAt | Composite primary key clubId/userId; userId index |
| Discussion | id, clubId, authorId, body, createdAt | clubId/createdAt/id index |
| Comment | id, discussionId, authorId, body, createdAt | discussionId/createdAt/id index |
| Review | id, bookId, userId, rating, body, createdAt, updatedAt | Unique bookId/userId; DB CHECK rating between 1 and 5 |
| Recommendation | id, bookId, userId, message, createdAt, updatedAt | Unique bookId/userId; createdAt/id index |
| ReadingListEntry | userId, bookId, addedAt | Composite primary key userId/bookId; userId/addedAt index |

Foreign keys protect every relationship. Default to restrictive deletion for content; no destructive cascade of discussions/reviews. Account/content deletion is outside current scope. Membership removal does not remove authored content.

Create club and creator membership in one transaction. Review/recommendation/list joins use atomic upserts backed by unique constraints. Counts come from persisted membership rows, not client-supplied values.

Seed books use stable IDs; keep a mapping from demo IDs to seed IDs during frontend integration. Do not automatically upload localStorage demo content into real accounts.

Deployment prerequisites: verify zero-cost provider terms and runtime compatibility before relying on Neon/Vercel. Use a separate development database; migrations require reviewed SQL and explicit approval if destructive. No hosted credentials are needed for this design document.
