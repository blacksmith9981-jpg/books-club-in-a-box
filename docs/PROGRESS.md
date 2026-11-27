# Progress

## Current phase
Integration with the Django backend — Phases 3–5 complete; Phase 6 (testing) next.

## Completed
- 2026-11-27 Phase 5: Google Books search in the collection (`src/GoogleSearch.jsx`). When a search text is typed, "Can't find it here?" offers "Search Google Books for …"; results show cover, genre, author and year. Signed-in readers can "Add to the collection" (books we already have show "In the collection · Open …" instead); visitors see "Sign in to add". If Google is unavailable the server's friendly message is shown. Book descriptions keep their paragraph breaks.
- 2026-11-26 Phase 4: every page uses the real API. Catalog (129 books, server search, genre counts, sort, "Show more"), book detail with all readers' reviews (write/edit/delete own), shelf with statuses and filter tabs, clubs list/search/"My circles", club page with members, join/leave, member-only posting, replies, edit/delete own posts and replies, "Recommended to this circle", create club with catalog book search, recommendations to a reader or club with Received/Sent tabs. Failed sign-in offers "Create an account with this email". Demo-only localStorage data (books.js, customClubs.js, books-club-* keys) removed.
- 2026-11-25 Phase 3: `src/api.js` API client (token attach, single shared refresh, readable errors), `AuthContext` (session restore, `RequireAuth`), real register/login/logout forms with server field errors, header shows username + Sign out, profile page saved to the server. Exact package versions pinned; Vitest + Testing Library and ESLint added (`npm test`, `npm run lint`).
- Expanded backend API contract with payloads, access rules, validation, errors, pagination and acceptance checks; documented relational data model and transaction boundaries. These are design targets, not running backend features.
- Added create-club form with required name/description, book selection, browser persistence, routed details and automatic creator membership.
- Added sign-in/register form previews, native validation and explicit non-authenticated messaging; no credentials are stored or transmitted.
- Added editable demo profile: username, biography, reading interests, saved portrait, cancel changes, validation, and browser persistence.
- Added per-book recommendations with optional messages, editable notes, Reader picks navigation, empty state, and browser-only persistence/error feedback.
- Added individual book pages and browser-local 1–5 star reviews, editable after saving, with required-text validation and storage-failure feedback.
- Added My Shelf with collection save/remove controls, shared route state, browser persistence, duplicate protection, empty state, and storage-failure feedback.
- Added browser-local demo membership, discussion posts, replies, blank-input guards, per-club storage, and storage-failure notices.
- Built mock club discovery with three reading circles, name/genre search, empty-state reset, linked club details, and current-book artwork.
- Replaced normal text-only book covers with real edition image URLs, consistent display frames, and an image-error fallback. Recorded the user's cover-quality requirement in engineering rules.
- Added six sample books, original typographic covers, title/author search, genre filtering, expandable descriptions, and empty-state reset.
- Audited repository: empty Git repository with no prior application files or commits.
- Created durable engineering rules, project plan, progress log, architecture decisions, draft API contract, and beginner setup guide.
- Created React/Vite frontend scaffold with Tailwind integration, React Router routes, and the editorial visual foundation.
- Verified the production build and reviewed the local homepage plus the Clubs route in a browser.

## In progress
- None.

## Blockers
- None.

## Next task
- Phase 6: requirements test matrix (FR-01 to FR-12), load checks, Chrome/Firefox/Edge checks.

## Verification
- 2026-11-27 Phase 5: `npm test` 25/25 (new: search + import, results stay on screen while the collection reloads, sign-in prompt, unavailable message), lint clean, build OK; backend 67/67. Live check with the real Google key: "project hail mary" → 20 results, the two editions matching our catalog book show "In the collection"; imported "Lessons in Chemistry" → appears in the collection and has its own book page; importing it again or another edition returns the same book (no duplicate); import without sign-in → 401. Found and fixed: results vanished after Add, duplicate of a catalog book in another edition, raw HTML in Google descriptions, long Google genres ("Fiction / Romance / General" → "Fiction"), page-curl on thumbnails; searches now ask Google for English editions. Test imports and QA account deleted afterwards.
- 2026-11-26 Phase 4: `npm test` 23/23, lint clean, build OK; backend 63/63. Browser check against the real API with demo content: catalog shows 129 books, Fantasy filter = 11, "austen" = 3, Show more 24→48, zero failed covers; unregistered sign-in shows the create-account link with the email prefilled; QA account joined The Classics Circle (member count 3→4), posted, replied (2→3 replies), edited (marked "edited") and everything persisted after reload; reviewed Pride and Prejudice (average 4.5→4.3, 3 reviews); recommended to the club (visible in Sent and in the club's "Recommended to this circle"); shelf status change persisted; created a club with Dune via search; no horizontal scroll at 375px on six pages. Found and fixed: tab titles on pages that load data, 4.5 average showing five stars, club recommendations not visible to members. QA account and its content deleted afterwards.
- 2026-11-25 Phase 3: `npm test` 15/15 pass, `npm run lint` clean, `npm run build` passes. Browser check against the real Django API: registered a QA account (auto sign-in, username in header), edited bio + interest and confirmed after reload, signed out (header returns to Sign in, /profile redirects to /login), wrong password shows "Invalid email or password.", correct login with mixed-case email returns to /profile; 375px mobile header fits without horizontal scroll. Found and fixed: stale tab title after reload on protected pages; sign-out from /profile landed on login. QA account deleted afterwards.
- 2026-11-12: inspected profile at 1280px and 390px, registration at both sizes, and reader-picks mobile header/layout. Profile controls and actions fit mobile. Fixed joined words in document titles and route scrolling that hid the header. Malformed fragment URL rendered without a crash and main landmark received focus. Remaining: full review/recommendation content visual checks and cross-browser coverage.
- Prior session browser checks confirmed automatic creator membership (discussion form available immediately), empty-message recommendation saving and reload persistence, and registration preview validation/reset without claiming account creation.
- Added route title/focus/scroll handling, keyboard skip link, useful 404 recovery, and corrected stale homepage copy.
- 2026-11-10 build passed; browser create-club form rejected empty input and created a routed QA circle. Creator membership initialization corrected after inspection; retest pending.
- Profile browser checks from the preceding session passed: save/reload of username, bio and interests; blank username disabled saving; cancel restored saved values.
- 2026-11-09 browser review QA: keyboard Right arrow changed 4 to 5 stars; saving and reloading retained rating/text; editing text and reloading retained the edit; another book opened with an empty review and disabled save. Labelled QA review remains on Pride and Prejudice. Desktop/mobile review visual QA remains pending.
- 2026-11-07 shelf browser QA passed: saved Pride and Prejudice from Discover, navigated to My Shelf, confirmed it survived reload, removed that test book, and confirmed the empty shelf survived reload. Original empty shelf state restored.
- 2026-11-07 mobile visual review at 390×844: all six real covers rendered in the collection; search/filter controls, two-column cards, club navigation/title, and discussion/reply forms fit the viewport. No visible horizontal clipping in inspected views. Viewport override reset afterward.
- 2026-11-07 browser QA passed: joining, blank-submit disabled state, discussion publishing, reply publishing, and membership/post/reply persistence after reload. Slow Pages remained unjoined when Classics was joined, confirming membership isolation. QA-labelled sample content remains in this browser at localhost:5173.
- Cover QA found and fixed an image-height issue using an explicit 2:3 cover container. Browser screenshot confirmed complete Pride and Prejudice and To the Lighthouse artwork in the two-column layout. Full mobile/desktop and remaining-cover checks are still pending.
- `npm run build` passed on 2026-11-06.
- Browser QA: homepage content and `/clubs` client-side route rendered successfully at `http://localhost:5173`.
