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
| 2. Backend corrections | **Done** 2026-11-25 — email login, profile interests/username, password rules, bug fixes E2–E9, pagination, 129-book catalog (14 genres), Google Books search/import, 61 automated tests passing |
| 3. Frontend groundwork (accounts) | **Done** 2026-11-25 — API client with token renewal, real register/login/logout, profile saved to server, pinned packages, 15 frontend tests + lint |
| 4. API integration | **Done** 2026-11-26 — every page uses the API; recipient picker and reading statuses brought forward from Phase 5; `seed_demo` demo content; 23 frontend + 63 backend tests |
| 5. Feature completion (Google Books search UI) | **Done** 2026-11-27 — search + "Add to the collection" in the frontend; import de-duplicates by volume, ISBN or title + author; clean descriptions and genres; English editions; 25 frontend + 67 backend tests |
| Redesign (owner request) | **Done** 2026-11-27 — likes, public reader profiles, reading previews on the backend; full visual redesign on the frontend; 77 backend + 27 frontend tests |
| 6. Testing | **Done** 2026-11-29 — see TEST_REPORT.md: FR-01..12 pass; NFR-01/02/03/05/06/08 pass; NFR-07 Chrome+Edge pass, Firefox needs updating; NFR-04 N/A (local). 92 backend + 28 frontend tests |
| 7. Finalization | Not started |

## Phase 2 notes
- All audit issues E1–E9 fixed and covered by tests (E4 resolved by decision D4: public read, member-only posting).
- Google Books refuses keyless requests from this network (quota 0, checked 2026-11-25). The search endpoint returns a friendly 503 until `GOOGLE_BOOKS_API_KEY` is set; see SETUP.md.
- The catalog is curated in `books/data/catalog.json` (descriptions written for this project; covers via Open Library ISBN, all 129 checked to exist on 2026-11-25).
- Email uniqueness is enforced in the API (case-insensitive) rather than as a database constraint, because the project uses Django's built-in User model.
- API error messages are now English to match the frontend.
- Next (Phase 3): frontend API client + real register/login/logout.

## Phase 5 notes
- The owner's key is stored only as the Windows user environment variable `GOOGLE_BOOKS_API_KEY` (not in any file). Checked live 2026-11-27: searches return results.
- Import returns the existing book (HTTP 200) instead of creating a duplicate when the same Google volume, the same ISBN, or the same title + author (case-insensitive, any edition) is already in the catalog. Search results mark those books with `local_id`.
- Google descriptions arrive as HTML; they are stored as plain text with paragraph breaks. Categories such as "Fiction / Romance / General" are stored as "Fiction". Searches send `langRestrict=en`.
- If another local server (e.g. Laragon/Laravel) also listens on port 8000, requests reach it instead of Django. Stop it or use another port (see SETUP.md).

## Redesign notes (2026-11-27)
- Likes: `DiscussionLike` / `CommentLike` (one per reader, members only). Discussions return like_count, liked, last_activity; replies return like_count, liked.
- `/api/readers/<username>/` public profile: bio, interests, stats, currently reading, circles, recent reviews. Never includes the email. The profile page tells readers what is visible.
- `/api/books/<id>/preview/` finds a Google Books edition that can be read in the embedded viewer, preferring full view (public-domain). Cached for a day in memory. Google has no free full scan of some classics (e.g. Frankenstein, Dracula); those show sample pages.

## Phase 6 notes
- Requirement-by-requirement acceptance tests: `config/tests_requirements.py`.
- Load test script and results: `loadtest/`. SQLite now runs in WAL mode with an immediate write lock and a 20 s busy wait (settings), which removed slow saves under load.
- Optional `DJANGO_DB_PATH` points the server at another database file (used for load tests on a copy).
- Waitress (pure-Python production server) added to requirements for realistic load testing; `runserver` is still the everyday command.
- Open item: owner updates Firefox (installed 95) and repeats the short manual check in TEST_REPORT.md.

## Free library (2026-11-30, replaces the Google Books preview)
- Google's embedded preview only showed a few pages for most books, so it was removed (endpoint `/api/books/<id>/preview/` and its tests).
- 49 public-domain classics can now be read in full inside the site: texts from Standard Ebooks (CC0), downloaded once with `fetch_free_texts` into `books/data/texts/` (about 13 MB, gzip) and loaded into the new `Chapter` table by `seed_books`. HTML is reduced to a safe tag list (no attributes, links, images or scripts) before it is stored.
- 20 classics added to the catalog (149 books); The Republic and A Room of One's Own have no Standard Ebooks edition and stay without a reader.
- New: `?free=true` filter, `free_to_read` / `reading_minutes` on books, chapters API, `ReadingProgress` (remembers chapter + position per reader).
- 98 backend tests.
