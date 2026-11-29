# Tools and Technologies: Books Club in a Box

Every tool, framework, library, platform and service used in the project, what it is, and how we used it. Screenshots are in the `screenshots/` folder next to this file.

**Paid tools:** only Claude (AI assistant, used for help) is a paid product; see `Paid_Tools_Links.txt` in the repository root. Everything else is free or open source.

## 1. Planning, design and teamwork

| Tool | Type | How we used it | Screenshot |
|---|---|---|---|
| Trello | Project tracking (free plan) | One card per requirement (FR-01 to FR-12, NFR-01 to NFR-08) with its ID and description; the cards map to the SRS requirement IDs | `trello_board.png` (to add) |
| draw.io (diagrams.net) | UML and diagram editor (free) | Drew the eight proposal diagrams: use case, class, sequence, activity, state, context, component, deployment | `drawio_diagram.png` (to add) |
| Google Docs / Google Drive | Shared documents (free) | Wrote and shared the proposal and user stories | `google_drive_docs.png` (to add) |
| WhatsApp | Messaging (free) | Daily team communication | `whatsapp_group.png` (to add; hide phone numbers) |
| Microsoft Word / PDF | Documents | Final SRS delivered as .docx and .pdf (`docs/SRS/`) | See the SRS files |

## 2. Writing and running the code

| Tool | Version | How we used it | Screenshot |
|---|---|---|---|
| Visual Studio Code | current | Code editor and terminals for both projects | `vscode.png` (to add) |
| Git | 2.55 | Version control, one commit per increment | `github_repo.png` (to add after upload) |
| GitHub | n/a | Hosts the submission repository | `github_repo.png` (to add after upload) |
| Python | 3.15 | Backend language | `terminal_backend_all.png` |
| Node.js and npm | 22 / 10 | Install frontend packages, run the dev server, build and tests | `terminal_frontend_build.png` |
| Claude (Anthropic) | Claude Code | AI assistant used for help with coding, debugging, testing and documentation; all work was reviewed and tested by the team | `claude.png` (optional) |

## 3. Backend (server)

| Technology | Version | How we used it | Screenshot |
|---|---|---|---|
| Django | 6.1 | Web framework: models, migrations, admin site, settings, test runner | `django_admin.png` |
| Django REST Framework | 3.18 | The JSON REST API (serializers, views, permissions, pagination, browsable API) | `django_rest_api.png` |
| Simple JWT | 5.5 | Sign-in tokens: 30-minute access tokens, 7-day refresh tokens, rotation and blacklist on sign-out | `terminal_backend_requirements.png` (FR-02, NFR-01 tests) |
| django-cors-headers | 4.9 | Lets the frontend address call the API from the browser | n/a |
| SQLite | 3.53 | The database (one file); WAL mode for many simultaneous users | `terminal_loadtest.png` |
| Waitress | 3.0 | Production-style web server used for the load tests and hosting | `terminal_loadtest.png` |

## 4. Frontend (website)

| Technology | Version | How we used it | Screenshot |
|---|---|---|---|
| React | 19.3 | Builds every page as components | `react_site_home.png` |
| Vite | 8.3 | Development server and production build | `terminal_frontend_build.png` |
| React Router | 7.18 | Page addresses such as `/clubs/1` and `/books/4/read/1` | `react_site_home.png` |
| Tailwind CSS | 4.3 | CSS tooling (the site's own design system lives in `styles.css`) | n/a |
| Motion (Motion for React) | 14.10 | Animations: page turns, scroll reveals, 3D book covers, likes | `react_site_home.png` |
| Fontsource fonts | 5.3 | EB Garamond, Libre Franklin and Courier Prime, bundled with the site | `standard_ebooks_text_in_reader.png` |

## 5. Testing and quality

| Tool | Version | How we used it | Screenshot |
|---|---|---|---|
| Django test runner | 6.1 | 98 backend tests, including one acceptance test per requirement | `terminal_backend_all.png`, `terminal_backend_requirements.png` |
| Vitest | 5.1 | 33 frontend tests | `terminal_frontend_tests.png` |
| Testing Library and jsdom | 16 / 29 | Tests the pages the way a user uses them (by labels and buttons) | `terminal_frontend_tests.png` |
| ESLint | 10.15 | Checks the frontend code for mistakes | n/a (no output means clean) |
| Postman | current | Trying API requests by hand during development | `postman_request.png` (to add) |
| Load-test script | in `backend/loadtest/` | 50 and 100 simultaneous users (NFR-2, NFR-6) | `terminal_loadtest.png` |
| Microsoft Edge / Google Chrome (headless) | 158 | Automated browser checks of seven pages and screenshots (NFR-7) | `edge_browser_check.png` |

## 6. External services and data

| Service | Cost | How we used it | Screenshot |
|---|---|---|---|
| Google Books API | Free (API key) | Searching for books not in the catalog and adding them | `google_cloud_books_api.png` (to add; hide the key) |
| Open Library Covers | Free | Book cover images by ISBN | `react_site_home.png` |
| Standard Ebooks | Free, CC0 | Full texts of 49 public-domain classics for the free library (downloaded once, stored in the project) | `standard_ebooks_text_in_reader.png` |

## 7. Hosting (deployment)

| Platform | Cost | How we use it | Screenshot |
|---|---|---|---|
| Vercel | Free (Hobby plan) | Hosts the built React website; redeploys automatically from GitHub | `vercel_dashboard.png` (to add after deployment) |
| PythonAnywhere | Free plan | Runs the Django API and keeps the SQLite database file | `pythonanywhere_dashboard.png` (to add after deployment) |

## Screenshots

![Django REST Framework browsable API showing a book search](screenshots/django_rest_api.png)

![Django administration site](screenshots/django_admin.png)

![The React website (home page)](screenshots/react_site_home.png)

![The reader showing a Standard Ebooks text](screenshots/standard_ebooks_text_in_reader.png)

![Backend tests: one acceptance test per requirement](screenshots/terminal_backend_requirements.png)

![Backend tests: full suite](screenshots/terminal_backend_all.png)

![Frontend tests (Vitest and Testing Library)](screenshots/terminal_frontend_tests.png)

![Frontend production build (Vite)](screenshots/terminal_frontend_build.png)

![Load test results](screenshots/terminal_loadtest.png)

![Browser check in Microsoft Edge](screenshots/edge_browser_check.png)

### Screenshots still to add (team)

Save each image in `screenshots/` with exactly this name, then add a line like `![Trello board](screenshots/trello_board.png)` above:

- `trello_board.png`: the Trello board with the FR and NFR cards
- `drawio_diagram.png`: one of the diagrams open in draw.io
- `google_drive_docs.png`: the shared proposal or user stories in Google Docs or Drive
- `whatsapp_group.png`: the team chat (hide phone numbers and private messages)
- `vscode.png`: the project open in Visual Studio Code
- `postman_request.png`: an API request in Postman, for example `GET http://127.0.0.1:8000/api/books/`
- `google_cloud_books_api.png`: the Books API page in Google Cloud Console (**hide the API key**)
- `github_repo.png`: the submission repository on GitHub
- `vercel_dashboard.png` and `pythonanywhere_dashboard.png`: after deployment
