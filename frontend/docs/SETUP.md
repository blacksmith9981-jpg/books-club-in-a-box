# Setup Guide (frontend)

## Requirements
- Node.js 20+ and npm
- The Django backend running (see `../BooksClubBackend/SETUP.md`)

## First time (PowerShell, inside the `Books CLub frontend` folder)

```powershell
npm ci
```

`npm ci` installs the exact package versions recorded in `package-lock.json`.

## Every day — two terminals

Terminal 1, backend (inside `BooksClubBackend`):

```powershell
.\venv\Scripts\Activate.ps1
python manage.py runserver
```

Terminal 2, frontend (inside `Books CLub frontend`):

```powershell
npm run dev
```

Open http://localhost:5173. (Use `localhost`, which the backend allows; `127.0.0.1:5173` is allowed too.)

## Checks

```powershell
npm test        # automated tests (expected: all passed)
npm run lint    # code checks (expected: no output)
npm run build   # production build into dist/
```

## Environment variables

Optional. Copy `.env.example` to `.env.local` to point at a different API address:

```
VITE_API_URL=http://127.0.0.1:8000/api
```

Never put secrets in frontend variables: everything starting with `VITE_` is visible in the browser.
The Google Books API key is therefore set on the **backend** only (`GOOGLE_BOOKS_API_KEY`, see the backend SETUP.md).

**Port 8000 already in use?** Another local server (for example Laragon/Laravel) on port 8000 will answer
instead of Django and pages show "could not be found" errors. Stop that server, or run Django on another
port (`python manage.py runserver 8001`) and set `VITE_API_URL=http://127.0.0.1:8001/api` in `.env.local`.

## Deployment

Local only for now. If deployment is needed later (Vercel), the API address and the backend's
CORS_ALLOWED_ORIGINS must be updated together.
