# Project status and decisions

## Decisions (confirmed by the project owner, 2026-11-24)

| # | Decision | Notes |
|---|---|---|
| D1 | Backend stays **Python / Django / DRF / Simple JWT**; database stays **SQLite** | Replaces the earlier Node/Express/Prisma/Neon plan in the PDF guides and the frontend `AGENTS.md`/`docs/` (those docs are outdated until Phase 7). |
| D2 | **Google Books API is in scope** | Approved scope extension (the original proposal listed it as out of scope). Books found on Google are saved into the local `Book` table, de-duplicated by Google volume ID. Free; no billing. |
| D3 | Reading statuses (Want to Read / Currently Reading / Finished) | Owner asked for a recommendation; see "Reading statuses" below. |
| D4 | Club discussions: **anyone can read; only members can post, comment** | Matches the current backend behaviour. |
| D5 | Images: owner delegated the choice | See "Images" below. |

### Reading statuses — recommendation: keep
The backend already has them, they are tested, and FR-11 (add / view / remove) is still fully met. Removing them saves almost no work, while keeping them only needs a small status selector on the shelf page. Default status is "Want to Read", so the simple add/remove flow still works.

### Images — recommendation
- **Book covers:** image URLs only (Google Books thumbnails, Open Library for seed books). No upload.
- **Profile photo:** not planned. The restored frontend source shows the profile uses a letter monogram, not a photo, and no FR requires uploads. (Earlier note assumed a portrait upload area; corrected after reading `src/Profile.jsx`.)
- **Club covers:** none; a club shows its current book's cover. Not required by any FR.
- No Cloudinary or other external service.

## Phase tracker

| Phase | Status |
|---|---|
| 1. Project recovery and configuration (backend) | **Done** — skeleton, settings, migrations, seed, 49/49 endpoint smoke checks |
| 1. Project recovery (frontend source) | **Done** — `src/` restored by owner 2026-11-25; `npm ci` + `npm run build` pass (bundle size matches the earlier build) |
| 2. Backend corrections | Not started |
| 3. Frontend corrections | Not started |
| 4. API integration | Not started |
| 5. Feature completion (Google Books, profile photo, statuses UI) | Not started |
| 6. Testing | Not started |
| 7. Finalization | Not started |

## Known backend issues to fix in Phase 2
E1 login by email (FR-02) · E2 duplicate email on profile update · E3 username/interests in profile (FR-12) · E5 reading-list PATCH can change book → 500 · E6 club + membership not atomic · E7 duplicate review race → 500 · E8 recommendation edge cases · E9 discussion title vs frontend body-only form · weak password validation at registration · no pagination · N+1 queries · no automated tests.
