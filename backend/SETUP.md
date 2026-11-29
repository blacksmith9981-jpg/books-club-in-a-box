# Books Club in a Box - Backend Setup

Django + Django REST Framework + Simple JWT. Database: SQLite (`db.sqlite3`).

## First-time setup (PowerShell, inside the `BooksClubBackend` folder)

    python -m venv venv
    .\venv\Scripts\Activate.ps1
    pip install -r requirements.txt
    python manage.py migrate
    python manage.py seed_books
    python manage.py createsuperuser

Optional demo community (6 clubs, discussions, reviews by demo readers who cannot sign in):

    python manage.py seed_demo
    python manage.py seed_demo --remove    # deletes all demo readers and their content

`seed_books` loads 149 books in 14 genres from `books/data/catalog.json`
(covers from Open Library) and the **free library**: the full text of 49 public-domain
classics from `books/data/texts/` (Standard Ebooks, CC0). It is safe to run again; it never
duplicates books. `python manage.py seed_books --skip-texts` loads only the catalog.

The texts are already in the project. Developers only: `python manage.py fetch_free_texts`
downloads them again from Standard Ebooks (list in `books/data/free_books.json`).

## Every day

    .\venv\Scripts\Activate.ps1
    python manage.py runserver

API: http://127.0.0.1:8000/api/books/   Admin panel: http://127.0.0.1:8000/admin/

## Run the automated tests

    python manage.py test

Expected: `Ran 98 tests ... OK`. Requirement-by-requirement results: TEST_REPORT.md. Load tests: loadtest/README.md.

## Configuration (environment variables, optional for local work)

| Name | Default | Meaning |
|---|---|---|
| DJANGO_SECRET_KEY | dev-only key | Must be set for any shared/deployed copy |
| DJANGO_DEBUG | true | Set `false` when deployed |
| DJANGO_ALLOWED_HOSTS | localhost,127.0.0.1 | Comma-separated |
| CORS_ALLOWED_ORIGINS | http://localhost:5173,http://127.0.0.1:5173 | Frontend addresses allowed to call the API |
| GOOGLE_BOOKS_API_KEY | (none) | Free key that enables "search Google Books". Without it Google refuses requests and the API answers 503 with a friendly message; the local catalog still works. |

Save the key once for your Windows user (never commit keys), then close and reopen VS Code / the terminal:

    [Environment]::SetEnvironmentVariable("GOOGLE_BOOKS_API_KEY", "your-AIza...-key", "User")

Check it (prints only yes/no, not the key):

    if ($env:GOOGLE_BOOKS_API_KEY -like "AIza*") { "Real key is set" } else { "Not set" }

Test: run the server and open http://127.0.0.1:8000/api/books/external-search/?q=dune

Or, for the current PowerShell window only: `$env:GOOGLE_BOOKS_API_KEY = "your-key"`.

**Port 8000 busy?** If another local server (for example Laragon/Laravel) also uses port 8000,
the browser reaches it instead of Django ("route could not be found"). Stop it, or run
`python manage.py runserver 8001` and set the frontend's `VITE_API_URL` to `http://127.0.0.1:8001/api`.

### Getting a free Google Books API key
1. Open https://console.cloud.google.com/ and sign in.
2. Create a project (any name). Do not enable billing.
3. "APIs & Services" -> "Library" -> search "Books API" -> Enable.
4. "APIs & Services" -> "Credentials" -> "Create credentials" -> "API key". Copy it.
5. Optional but recommended: "Restrict key" -> API restrictions -> Books API.

## Tokens
Login returns an access token (30 minutes) and a refresh token (7 days).
Send `Authorization: Bearer <access>` on protected requests. Refresh tokens are
**rotated**: every `/api/auth/token/refresh/` call returns a new refresh token
and the old one stops working, so the frontend must save the new one.

## API list

Lists marked "paged" return `{"count", "next", "previous", "results": [...]}`
and accept `?page=` and `?page_size=` (default 24, max 100).

| Purpose | Method | URL | Login? |
|---|---|---|---|
| Register | POST | /api/auth/register/ `{username, email, password}` | No |
| Login (email) | POST | /api/auth/login/ `{email, password}` -> `{access, refresh, user}` | No |
| Logout | POST | /api/auth/logout/ `{refresh}` | Yes |
| Token refresh | POST | /api/auth/token/refresh/ `{refresh}` | No |
| View / edit own profile | GET / PATCH | /api/me/ `{username, email, bio, interests[]}` | Yes |
| Books (paged) | GET | /api/books/?search=&genre=&ordering=title\|author\|newest\|oldest\|rating | No |
| Genres with counts | GET | /api/books/genres/ | No |
| Book detail | GET | /api/books/<id>/ | No |
| Search Google Books | GET | /api/books/external-search/?q= | No |
| Save a Google book locally (returns the existing book if already in the catalog) | POST | /api/books/import/ `{google_volume_id}` | Yes |
| Clubs (paged) | GET | /api/clubs/?search=&mine=true | No |
| Create club | POST | /api/clubs/ `{name, description, current_book?}` | Yes |
| Club detail / edit / delete | GET / PATCH / DELETE | /api/clubs/<id>/ | Edit: creator |
| Join / leave club | POST | /api/clubs/<id>/join/ , /api/clubs/<id>/leave/ | Yes |
| Club members | GET | /api/clubs/<id>/members/ | No |
| Discussions (paged) / create | GET / POST | /api/clubs/<id>/discussions/ `{content, title?}` | Read: anyone. Post: member |
| Discussion detail / edit / delete | GET / PATCH / DELETE | /api/discussions/<id>/ | Edit: author |
| Comments / add comment | GET / POST | /api/discussions/<id>/comments/ `{content}` | Read: anyone. Post: member |
| Comment edit / delete | PATCH / DELETE | /api/comments/<id>/ | Author |
| Like / unlike a discussion | POST / DELETE | /api/discussions/<id>/like/ -> `{liked, like_count}` | Member |
| Like / unlike a reply | POST / DELETE | /api/comments/<id>/like/ | Member |
| Public reader profile | GET | /api/readers/<username>/ (no email) | No |
| Free books only | GET | /api/books/?free=true (each book has `free_to_read`, `reading_minutes`) | No |
| Free book: table of contents | GET | /api/books/<id>/chapters/ -> `{book, chapters[], license, source_url, progress}` | No |
| Free book: one chapter | GET | /api/books/<id>/chapters/<n>/ -> `{title, content, previous, next, total}` | No |
| Books I have started | GET | /api/reading-progress/ | Yes |
| Save / read my place | PUT / GET | /api/reading-progress/<book_id>/ `{chapter, position 0-1}` | Yes |
| Reviews / add review | GET / POST | /api/books/<id>/reviews/ `{rating 1-5, text?}` | Post: yes (one per book) |
| Review edit / delete | PATCH / DELETE | /api/reviews/<id>/ | Owner |
| Recommend | POST | /api/recommendations/ `{book, to_username? , club?, message?}` | Yes |
| Recommendations | GET | /api/recommendations/?box=received\|sent\|club&club=<id> | Yes |
| Reading list | GET | /api/reading-list/?status=want_to_read\|reading\|finished | Yes |
| Save book | POST | /api/reading-list/ `{book, status?}` | Yes |
| Change status | PATCH | /api/reading-list/<book_id>/ `{status}` | Yes |
| Remove book | DELETE | /api/reading-list/<book_id>/ | Yes |

Errors use DRF's format: `{"field": ["message"]}` for validation, `{"detail": "message"}` otherwise.
