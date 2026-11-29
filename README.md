# Books Club in a Box

A web platform for readers: discover books, **read 49 public-domain classics in full**, join book clubs, discuss, review, recommend and keep a personal reading list.

Software Engineering course project, Salim Habib University, Fall 2026. Team: Muhammad Hayyan (F25CSC064), Sharjeel Mahmood (F25CSC107), Nasir Jafri (F25CSC051).

**Live site:** https://books-club-in-a-box.vercel.app  
**Live API:** https://booksclub.pythonanywhere.com/api/books/

![Home page](docs/SRS/screenshots/01_home.png)

## Features

| Area | What you can do | Requirement |
|---|---|---|
| Accounts | Register, sign in with email and password, sign out | FR-01, FR-02 |
| Catalog | Browse 149 books in 14 genres, search by title or author, filter and sort | FR-03, FR-04 |
| Free library | Read 49 public-domain classics in full: chapters, themes, text size, remembers your place | FR-14 |
| Book clubs | Create and join clubs, see members | FR-05, FR-06 |
| Discussions | Start discussions, reply, like posts and replies | FR-07, FR-08, FR-15 |
| Reviews | Rate 1 to 5 stars and write reviews | FR-09 |
| Recommendations | Recommend a book to a reader or a club, with a message | FR-10 |
| Reading list | Save books, mark Want to read / Reading / Finished, remove | FR-11 |
| Profiles | Edit your profile; view other readers' public pages | FR-12, FR-16 |
| Google Books | Find books that are not in the catalog and add them | FR-13 |

## Repository structure

```
README.md                 this file
Paid_Tools_Links.txt      paid tools used (submission requirement)
frontend/                 React website (Vite)
backend/                  Django REST API + SQLite
  SETUP.md                backend setup and full API reference
  TEST_REPORT.md          verification of every requirement
  loadtest/               load-test script and results
  test-evidence/          browser screenshots from testing
docs/
  SRS/                    Software Requirements Specification (.docx, .pdf, .md), diagrams, screenshots
  Tools_and_Technologies/ every tool used, how, with screenshots
```

## Technology

React 19, Vite 8, React Router 7, Motion, Tailwind CSS 4 · Django 6.1, Django REST Framework, Simple JWT · SQLite · Google Books API, Open Library Covers, Standard Ebooks. Details: [docs/Tools_and_Technologies](docs/Tools_and_Technologies/Tools_and_Technologies.md).

## Installation

You need **Python 3.12 or newer**, **Node.js 22** (or 20.19 and newer, with npm) and **Git**. Commands are for Windows PowerShell; on macOS or Linux use `source venv/bin/activate` instead of `.\venv\Scripts\Activate.ps1`.

```powershell
git clone https://github.com/blacksmith9981-jpg/books-club-in-a-box.git
cd books-club-in-a-box
```

### 1. Backend (terminal 1, in the `backend` folder)

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_books
python manage.py seed_demo
```

- `migrate` creates the SQLite database (`db.sqlite3`).
- `seed_books` loads the 149-book catalog and the 49 free-library texts (about 3 seconds).
- `seed_demo` (optional) adds six demo book clubs with discussions and reviews. Demo readers cannot sign in; create your own account in the website. `python manage.py seed_demo --remove` deletes the demo content.
- Optional: `python manage.py createsuperuser` creates an account for the admin site at http://127.0.0.1:8000/admin/.

### 2. Frontend (terminal 2, in the `frontend` folder)

```powershell
cd frontend
npm install
```

## Configuration

Everything works without configuration on your own computer. These optional settings are environment variables, **never written into files that are committed**:

| Variable | Where | Default | Purpose |
|---|---|---|---|
| `GOOGLE_BOOKS_API_KEY` | backend | none | Enables "Search Google Books". Get a free key in Google Cloud Console (APIs & Services → Library → Books API → Enable → Credentials → API key). Without it the rest of the site works. |
| `DJANGO_SECRET_KEY` | backend | development key | Must be set to a long random value on a public server |
| `DJANGO_DEBUG` | backend | `true` | Set `false` on a public server |
| `DJANGO_ALLOWED_HOSTS` | backend | `localhost,127.0.0.1` | Server host names, comma-separated |
| `CORS_ALLOWED_ORIGINS` | backend | `http://localhost:5173,http://127.0.0.1:5173` | Website addresses allowed to call the API |
| `DJANGO_DB_PATH` | backend | `backend/db.sqlite3` | Use another database file (for example a copy for load tests) |
| `VITE_API_URL` | frontend (`frontend/.env.local`) | `http://127.0.0.1:8000/api` | Address of the API |

Set the Google key once for your Windows user, then restart the terminal:

```powershell
[Environment]::SetEnvironmentVariable("GOOGLE_BOOKS_API_KEY", "your-key-here", "User")
```

## Running

Terminal 1 (backend, `backend` folder):

```powershell
.\venv\Scripts\Activate.ps1
python manage.py runserver
```

Terminal 2 (frontend, `frontend` folder):

```powershell
npm run dev
```

Open **http://localhost:5173**. The API runs at http://127.0.0.1:8000/api/.

If port 8000 is already used by another program (for example Laragon), stop that program, or run `python manage.py runserver 8001` and put `VITE_API_URL=http://127.0.0.1:8001/api` in `frontend/.env.local`.

## Tests

```powershell
# backend folder (venv active): 98 tests, including one acceptance test per requirement
python manage.py test

# frontend folder: 33 tests, code check and production build
npm test
npm run lint
npm run build
```

Results for every requirement, the load tests (50 and 100 simultaneous users) and the browser checks are in [backend/TEST_REPORT.md](backend/TEST_REPORT.md).

## Documentation

- [Software Requirements Specification](docs/SRS/) (Word, PDF and Markdown, with all diagrams)
- [Tools and Technologies](docs/Tools_and_Technologies/Tools_and_Technologies.md)
- [Backend setup and API reference](backend/SETUP.md)
- [Test report](backend/TEST_REPORT.md)
- [Deployment guide](docs/DEPLOYMENT.md)
- [Paid tools](Paid_Tools_Links.txt)

## Credits

- Public-domain book texts: [Standard Ebooks](https://standardebooks.org) (CC0).
- Cover images: [Open Library](https://openlibrary.org).
- Book search: [Google Books API](https://developers.google.com/books).
- Fonts: EB Garamond, Libre Franklin and Courier Prime (SIL Open Font License), via Fontsource.
