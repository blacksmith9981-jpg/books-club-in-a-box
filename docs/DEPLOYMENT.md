# Deployment guide

Live site: https://books-club-in-a-box.vercel.app (API: https://booksclub.pythonanywhere.com/api/).

The live site uses two free services:

- **PythonAnywhere** runs the Django API and keeps the SQLite database: `https://USERNAME.pythonanywhere.com/api/`
- **Vercel** serves the React website: `https://SITE.vercel.app`

Secrets (Django secret key, Google Books key) are typed only into PythonAnywhere's WSGI file. They are never committed.

## Part 1. Backend on PythonAnywhere

1. Create a free **Beginner** account at https://www.pythonanywhere.com (your username becomes the site address).
2. Open **Consoles → Bash** and run:

```bash
git clone https://github.com/blacksmith9981-jpg/books-club-in-a-box.git
cd books-club-in-a-box/backend
mkvirtualenv --python=/usr/bin/python3.13 booksclub
pip install -r requirements.txt
export DJANGO_SQLITE_WAL=false
python manage.py migrate
python manage.py seed_books
python manage.py seed_demo
python manage.py collectstatic --noinput
python manage.py createsuperuser
python -c "import secrets; print(secrets.token_urlsafe(50))"
```

   The last command prints a random secret key: copy it for step 4. (If `python3.13` is not found, use `python3.12`.)

3. Open the **Web** tab → **Add a new web app** → **Manual configuration** → **Python 3.13**.
4. On the Web tab:
   - **Virtualenv:** `booksclub`
   - **WSGI configuration file:** open it, delete everything, paste the contents of `backend/deploy/pythonanywhere_wsgi.py`, and replace `YOUR_USERNAME`, the secret key, the Vercel address (fill in after Part 2) and, optionally, the Google Books key. Save.
   - **Static files:** URL `/static/`, directory `/home/YOUR_USERNAME/books-club-in-a-box/backend/staticfiles`
   - **Security:** turn on **Force HTTPS**.
   - Click **Reload**.
5. Check: `https://YOUR_USERNAME.pythonanywhere.com/api/books/` shows a list of books.

## Part 2. Frontend on Vercel

1. Sign in at https://vercel.com with GitHub and choose **Add New → Project**, then import `books-club-in-a-box`.
2. **Root Directory:** `frontend`. Framework: **Vite** (detected automatically).
3. **Environment Variables:** `VITE_API_URL` = `https://YOUR_USERNAME.pythonanywhere.com/api`
4. Click **Deploy**. Vercel shows the site address, for example `https://books-club-in-a-box.vercel.app`.
5. Back on PythonAnywhere, put that address in `CORS_ALLOWED_ORIGINS` in the WSGI file and click **Reload**.

## Updating the live site

- Frontend: every push to GitHub redeploys automatically.
- Backend: in a PythonAnywhere Bash console run `cd ~/books-club-in-a-box && git pull && cd backend && workon booksclub && python manage.py migrate && python manage.py collectstatic --noinput`, then click **Reload** on the Web tab.

## Backups (NFR-10)

Download `backend/db.sqlite3` from the PythonAnywhere **Files** tab regularly (free accounts have no scheduled tasks). To restore, upload it back and click **Reload**.
