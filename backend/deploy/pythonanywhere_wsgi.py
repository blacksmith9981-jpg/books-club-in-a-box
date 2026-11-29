"""
TEMPLATE for the PythonAnywhere WSGI file (Web tab > "WSGI configuration file").
Copy everything below into that file on PythonAnywhere and replace the CAPITAL placeholders there.
Never put the real values back into this repository.
"""
import os
import sys

PROJECT = "/home/YOUR_USERNAME/books-club-in-a-box/backend"
if PROJECT not in sys.path:
    sys.path.insert(0, PROJECT)

os.environ["DJANGO_SETTINGS_MODULE"] = "config.settings"
os.environ["DJANGO_DEBUG"] = "false"
os.environ["DJANGO_SECRET_KEY"] = "PASTE_A_LONG_RANDOM_SECRET_KEY"
os.environ["DJANGO_ALLOWED_HOSTS"] = "YOUR_USERNAME.pythonanywhere.com"
os.environ["CORS_ALLOWED_ORIGINS"] = "https://YOUR_VERCEL_SITE.vercel.app"
os.environ["DJANGO_SQLITE_WAL"] = "false"   # PythonAnywhere stores files on a network disk
os.environ["GOOGLE_BOOKS_API_KEY"] = "PASTE_YOUR_GOOGLE_BOOKS_KEY"   # optional

from django.core.wsgi import get_wsgi_application  # noqa: E402

application = get_wsgi_application()
