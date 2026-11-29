# Books Club in a Box — Test report (Phase 6)

Date: 2026-11-29. Backend: Django 6.1 / DRF / SQLite. Frontend: React 19 / Vite 8.
Machine: the project laptop (Windows 11), everything running locally.

## Summary

| Area | Result |
|---|---|
| Functional requirements FR-01 to FR-12 | **12 / 12 pass** |
| Non-functional requirements | **6 pass, 1 partly verified (NFR-07: Firefox out of date), 1 not applicable yet (NFR-04)** |
| Backend automated tests | **98 pass** (`python manage.py test`), updated 2026-11-30 after the free library was added |
| Frontend automated tests | **33 pass** (`npm test`), lint clean, production build OK (updated 2026-11-30) |
| Load tests | NFR-02 and NFR-06 targets met with a wide margin |
| Browsers | Chrome 158 and Edge 158: 14 / 14 page checks pass. Firefox 95 (2021) loads the site; latest Firefox not tested yet |

## Verification table

"Acceptance test" = `config/tests_requirements.py`: one test per requirement that walks through it
like a reader, using only the public API and, where it matters, a real login (not a test shortcut).

| ID | Requirement (short) | How it was verified | Result |
|---|---|---|---|
| FR-01 | Register with username, email, password; duplicate email rejected | Acceptance test `test_FR01_…` (duplicate check ignores capital letters); `accounts/tests.py`; frontend register tests; browser | **Pass** |
| FR-02 | Log in with email + password; invalid credentials rejected with a message | Acceptance test `test_FR02_…` (401, "Invalid email or password."); frontend sign-in tests; browser | **Pass** |
| FR-03 | Browse catalog: title, author, genre, description | Acceptance test `test_FR03_…`; 129-book catalog; Chrome/Edge page checks of home and book page | **Pass** |
| FR-04 | Search by title or author | Acceptance test `test_FR04_…`; frontend search test; load test (search) | **Pass** |
| FR-05 | Logged-in user creates a club with name + description | Acceptance test `test_FR05_…` (creator becomes member; visitors 401; description required); `clubs/tests.py` | **Pass** |
| FR-06 | Join clubs and view their discussions | Acceptance test `test_FR06_…`; frontend join test; browser (quick Join) | **Pass** |
| FR-07 | Members start discussions | Acceptance test `test_FR07_…` (non-members get 403); frontend posting test | **Pass** |
| FR-08 | Members comment and see others' comments | Acceptance test `test_FR08_…`; frontend thread-page test | **Pass** |
| FR-09 | Rate 1–5 stars and write reviews | Acceptance test `test_FR09_…` (0 and 6 rejected, visitors 401, average updates); frontend review test | **Pass** |
| FR-10 | Recommend a book to another reader with an optional message | Acceptance test `test_FR10_…` (with and without message; recipient sees both); frontend recommendation test | **Pass** |
| FR-11 | Add, view, remove reading list | Acceptance test `test_FR11_…`; frontend shelf test | **Pass** |
| FR-12 | View and update username, description, interests | Acceptance test `test_FR12_…` (changes still there after signing in again); frontend profile test | **Pass** |
| NFR-01 | Passwords stored as salted hashes, never shown | Acceptance test `test_NFR01_…`: stored as `pbkdf2_sha256$…`, same password gives different hashes (salt), never in API responses | **Pass** |
| NFR-02 | Search results within 3 s for 95% of requests, 50 concurrent users | Load test (below): 95% within **0.11 s** (Waitress) / **0.20 s** (development server) | **Pass** |
| NFR-03 | Clearly labelled navigation for books, search, clubs, discussions | Frontend test "NFR-03 usability" (labelled nav links, search and genre fields, club search, Discussion tab); manual review at 1366 px and 375 px | **Pass** |
| NFR-04 | 99% monthly availability (deployed system) | Not applicable yet: the project runs locally by owner decision. Becomes testable after deployment (uptime monitor for a month) | **N/A** |
| NFR-05 | Reviews and posts still there after logout and login | Acceptance test `test_NFR05_…`: real login, post + review, real logout (token blacklisted), new login, both still shown | **Pass** |
| NFR-06 | 100 concurrent users, failures ≤ 1% | Load test (below): 100 users, **0 failures** in 3,766 requests (Waitress) | **Pass** |
| NFR-07 | Latest Chrome, Firefox, Edge | Chrome 158 and Edge 158: 7 pages each render with their data (headless check + screenshots). Firefox installed is **95 (2021)**: site loads and lays out correctly; full check needs the latest Firefox | **Partly verified** |
| NFR-08 | Separate modules for auth, catalog, clubs, discussions | Acceptance test `test_NFR08_…`: `accounts`, `books`, `clubs`, `discussions`, `reviews`, `readinglist` are separate Django apps, each with models, views, urls, serializers and its own tests | **Pass** |

## Load tests (NFR-02, NFR-06)

Script: `loadtest/run_load_test.py` (how to run: `loadtest/README.md`). Raw results: `loadtest/results/`.
Each virtual user pauses 1–3 s between requests. Always run against a copy of the database.

| Run | Server | Users | Requests | Failures | 95% within | Slowest |
|---|---|---|---|---|---|---|
| NFR-02 search | Waitress (8 threads) | 50 | 1,434 | 0 (0%) | **0.11 s** | 0.39 s |
| NFR-02 search | Django development server | 50 | 1,414 | 0 (0%) | 0.20 s | 1.43 s |
| NFR-06 mixed (25% search, browsing, clubs, discussions, profile, shelf, 8% writes) | Waitress | 100 | 3,766 | 0 (0%) | **0.65 s** | 1.08 s |
| NFR-06 mixed, before WAL setting | Development server | 100 | 2,981 | 0 (0%) | 1.61 s | 22.2 s (a save waiting for the database) |
| NFR-06 mixed, after WAL setting | Development server | 100 | 3,014 | 23 (0.76%) | 1.94 s | 3.67 s |
| Stress: mixed, pauses only 0.1–0.3 s | Waitress | 100 | 1,766 | 0 (0%) | 3.38 s | 3.72 s |

What the numbers mean:
- The targets are met with room to spare on a proper server (Waitress).
- Saving under load was slow at first (one save waited 22 s) because SQLite makes everyone wait while
  one person writes. Fix applied: SQLite "WAL" mode (readers keep reading during a write), an immediate
  write lock and a 20 s wait instead of an error (`config/settings.py`). Saves then took at most about 1.4 s
  for 95% of requests (development server) and 0.59 s (Waitress).
- The 23 failures in one development-server run were refused connections (status 0, nothing in the server
  log): Django's development server only queues about 10 waiting connections. It is meant for development,
  not for many users; still within the 1% limit.
- Under non-stop clicking the server tops out at about 30–40 requests per second, so pages slow to about
  3.4 s, but nothing fails.

## Browser checks (NFR-07)

The production build was served locally and opened in each browser with a fresh, temporary profile.
A page passes when its heading and its loaded data appear and no error box is shown.

| Page | Chrome 158 | Edge 158 |
|---|---|---|
| Home `/` (hero, collection) | Pass | Pass |
| Clubs `/clubs` | Pass | Pass |
| Club page `/clubs/1` | Pass | Pass |
| Thread page `/clubs/1/discussions/1` | Pass | Pass |
| Book page `/books/4` (reviews, "Read the full book") | Pass | Pass |
| Reader page `/readers/demo_amna` | Pass | Pass |
| Sign in `/login` | Pass | Pass |

Screenshots: `test-evidence/`. Firefox 95 rendered the home page correctly (`test-evidence/Firefox-home.png`);
two newer CSS features (`:has()`, `color-mix()`) are not in Firefox 95 and fall back gracefully
(a plain colour, no loading shimmer). Earlier in the project the site was also checked by hand at 375 px
(phone) on ten pages with no sideways scrolling.

### To finish NFR-07 (owner action, about 5 minutes)
1. Update Firefox: menu ☰ → Help → About Firefox → let it update → Restart.
2. Start the backend and frontend as usual, open http://localhost:5173 in Firefox and check:
   home page with the book shelf, search "austen", open a book, open Clubs → a club → a discussion,
   sign in, save a book to your shelf.
3. Tell me the result (or anything that looks wrong) and I'll mark NFR-07 as fully verified.

## How to repeat the automated checks

```powershell
# backend (BooksClubBackend folder, venv active)
python manage.py test
python manage.py test config.tests_requirements -v 2   # only the requirement tests

# frontend (Books CLub frontend folder)
npm test
npm run lint
npm run build
```
