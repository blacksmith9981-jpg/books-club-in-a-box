# Decisions

## 2026-11-30 — Free library instead of Google previews
Google Books' embedded viewer stopped after a few pages for most titles, which the owner found unacceptable. Copyrighted books cannot legally be shown in full, so reading is offered only for public-domain classics, in full, from Standard Ebooks (proofread, CC0). Texts are stored with the project (no outside server at reading time). Chapter HTML is cleaned to a safe tag list on the server, so the reader renders it with `dangerouslySetInnerHTML` (the only place in the app; the content never comes from users). Reading position is saved on the server for signed-in readers and in localStorage for visitors (a convenience, not shared data). Copyrighted books link to Open Library and Google Books instead.

## 2026-11-27 — Redesign: old library, modern motion
Owner asked to keep the colours and the vintage feel but make the site engaging and modern ("cinematic" motion, living covers, smooth page flow, book typography). Fonts are bundled npm packages (no Google Fonts requests). All motion uses the already-installed Motion library through `src/motion.jsx` so timings are consistent; every effect has a reduced-motion fallback, and tilt/parallax are off on touch screens. Covers keep object-fit: contain (never cropped). The opening scene plays fully once per browser session. Discussions moved to card + thread-page layout; replies live on the thread page. Likes (members only), public reader profiles (no email) and Google's embedded reader were added with backend support. A page that is animating out never redirects (prevents a loop with protected routes).

## 2026-11-27 — Google Books search (Phase 5)
Google Books is a second search, offered below the collection only after a reader types a search, so the curated catalog stays the main view and Google is called only on request. Results are not saved until a signed-in reader clicks "Add to the collection"; the server saves the book once and returns the existing book instead when the same Google volume, ISBN, or title + author (any edition) is already present. The API key lives only in the backend's GOOGLE_BOOKS_API_KEY environment variable, never in frontend files. Google descriptions are converted to plain text, long category paths are shortened to their first part, and searches ask for English editions (Google's own language labels are occasionally wrong).

## 2026-11-26 — Connected pages (Phase 4)
Lists use server pagination with a "Show more" button (24 books / 12 clubs per page) instead of numbered pages. Saving books, writing reviews, recommending, creating clubs and posting require sign-in; visitors can browse books, clubs and discussions. Failed sign-in keeps one generic message and adds a "Create an account with this email" link (owner chose option A). Recommendations need a recipient (a reader's username or one of your clubs), as the backend requires; club recommendations are shown to that club's members. Reading statuses (Want to read / Currently reading / Finished) are kept. Average ratings show whole stars rounded down with the exact number beside them. Demo community content comes from the backend `seed_demo` command (demo readers cannot sign in), not from browser storage.

## 2026-11-25 — Real accounts (Phase 3)
Backend is Django/DRF with Simple JWT (replaces the earlier Express + cookie-session plan; see BooksClubBackend/PROJECT_STATUS.md). The frontend stores the access/refresh token pair in localStorage under `books-club-auth` so readers stay signed in after reload. Trade-off: a script injected into the page could read the tokens; mitigations are that React escapes all user text, the app never uses dangerouslySetInnerHTML, access tokens expire after 30 minutes and refresh tokens rotate and are blacklisted on logout. All API calls go through `src/api.js`, which renews an expired access token once and signs the reader out locally if renewal fails. Login uses email + password (FR-02). Profile edits (username, bio, interests) are saved to the server; interest options come from the catalog genres.

## Backend boundary
Plan same-origin Express APIs, server-side opaque sessions, normalized email uniqueness, per-resource authorization and database-backed uniqueness. Keep demo localStorage isolated from real accounts. API_CONTRACT.md and DATA_MODEL.md define implementation targets; provider verification and actual security tests remain required.

## Route accessibility
Use rendered heading text to preserve spaces around line breaks. Ordinary route changes scroll to the document top so navigation remains visible; only valid anchors scroll to a section. Invalid encoded fragments are tolerated.
Client-side navigation updates the document title, focuses the main landmark, and scrolls to the requested section or page top. Keep a keyboard skip link and a useful 404 route. No animation is needed for these accessibility transitions.

## Frontend milestone — clubs and account previews
Custom clubs persist locally with UUID routes and creator membership. Login/register screens validate sample input only; they must not claim authentication success or persist credentials. Real accounts remain a backend milestone. User requests larger cohesive milestones with verification, rather than separate implementation/testing handoffs.

## Demo profile
Header now opens a clearly labelled browser-local profile instead of an inert sign-in button. This does not simulate real authentication. Profile edits are separate from the fixed Guest Reader labels in existing demo content until identity integration.

## Demo recommendations
Keep one recommendation per book per browser, with an optional editable note. Reader picks shows only the visitor's local demo recommendations; saving does not send messages or imply public publication.

## Demo reviews
Browser checks confirmed native keyboard rating selection and per-book persistence on 2026-11-09. Keep labelled QA content distinct from real reader reviews.
One editable Guest Reader review per book, stored under a book-specific browser key. Native radio inputs provide keyboard-operable 1–5 ratings. Do not present local reviews as shared community ratings.

## Demo reading list
Use shared React context across collection and shelf routes, persisting only valid unique sample book IDs in localStorage. Browser-only data is explicitly labelled; backend account ownership will replace this demo storage later.

## Demo discussions
Use per-club localStorage and a clearly labelled Guest Reader identity for frontend demonstration. This is not authentication or shared persistence. Membership gates reading and writing in the UI; real authorization must be enforced by the future backend. Preserve posts when leaving a demo club.

## Mock club discovery
Club pages reuse the real book-cover component and show clearly labelled sample membership counts. Each club has a routed detail page; joining and discussions remain deferred to the next cohesive task.

## Discovery collection
Keep sample books in a separate data module. Search and genre filters combine; native details controls expose descriptions accessibly.

## Front covers — user design correction
Cover objects reserve an explicit 2:3 aspect ratio; images are positioned within that box to avoid unresolved percentage-height sizing.
Real edition artwork is the default, including in the demo. Open Library ISBN cover URLs supply sample artwork; use consistent neutral display frames, object-fit containment, reserved space, lazy loading, and understated hover movement. A typographic fallback appears only on image failure. Future Google Books integration must preserve this presentation and supply the matching edition cover. External cover availability is not guaranteed.

## 2026-11-06 — Frontend-first delivery
Build and visually verify the complete interface with local mock data before connecting backend services. This follows the project brief and reduces integration churn.

## 2026-11-06 — Local-first scaffold
Use a Vite React single-page application locally during initial development. Deployment and provider accounts remain deferred until explicit approval.

## 2026-11-06 — Editorial foundation
Use paper ivory, oxblood, and antique-brass accents with a serif-led typographic system. The initial shell prioritizes spacious, publication-like reading over dashboard-style panels and respects reduced-motion preferences.
