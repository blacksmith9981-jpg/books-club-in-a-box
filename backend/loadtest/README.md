# Load tests (NFR-02, NFR-06)

`run_load_test.py` uses only the Python standard library. Each "virtual user" is a thread that keeps
making requests for the chosen time, pausing 1–3 seconds between requests like a real reader.

**Never point it at your real database**: it creates `lt_reader_*` accounts and saves/removes books.
Run it against a copy (PowerShell, in the `BooksClubBackend` folder):

```powershell
Copy-Item db.sqlite3 $env:TEMP\loadtest.sqlite3
$env:DJANGO_DB_PATH = "$env:TEMP\loadtest.sqlite3"
.\venv\Scripts\waitress-serve.exe --listen=127.0.0.1:8001 --threads=8 config.wsgi:application
```

In a second terminal (same folder, venv active):

```powershell
python loadtest/run_load_test.py --scenario search --users 50  --duration 60
python loadtest/run_load_test.py --scenario mixed  --users 100 --duration 90
```

Stop the server with Ctrl+C and delete `$env:TEMP\loadtest.sqlite3` afterwards.

- `search`: every request is a catalog search (20 different search words).
- `mixed`: 25% search, browsing pages, book pages, reviews, clubs, discussions, replies,
  signed-in profile and shelf requests, and 8% writes (save a book to the shelf, then remove it).
- `--think MIN MAX` changes the pause between requests (`--think 0.1 0.3` = stress test).
- `--out file.json` saves the report. Results from 2026-11-29 are in `results/`.

`python manage.py runserver` also works (`--base http://127.0.0.1:8000/api`), but Django's development
server only queues about 10 waiting connections, so heavy bursts can be refused; Waitress is a small
production server (pure Python, works on Windows) and is the fair way to measure.
