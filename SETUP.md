# Books Club in a Box - Backend Setup

This folder is now a complete Django project (manage.py, config/settings.py,
app configs and migrations are included). Database: SQLite (`db.sqlite3`).

## First-time setup (PowerShell, inside the `BooksClubBackend` folder)

    python -m venv venv
    .\venv\Scripts\Activate.ps1
    pip install -r requirements.txt
    python manage.py migrate
    python manage.py seed_books
    python manage.py createsuperuser

## Every day

    .\venv\Scripts\Activate.ps1
    python manage.py runserver

API: http://127.0.0.1:8000/api/books/   Admin panel: http://127.0.0.1:8000/admin/

## Configuration (environment variables, optional for local work)

| Name | Default | Meaning |
|---|---|---|
| DJANGO_SECRET_KEY | dev-only key | Must be set for any shared/deployed copy |
| DJANGO_DEBUG | true | Set `false` when deployed |
| DJANGO_ALLOWED_HOSTS | localhost,127.0.0.1 | Comma-separated |
| CORS_ALLOWED_ORIGINS | http://localhost:5173,http://127.0.0.1:5173 | Frontend addresses allowed to call the API |

## Tokens
Access token lasts 30 minutes, refresh token 7 days. Refresh tokens are
**rotated**: every `/api/auth/token/refresh/` call returns a new refresh token
and the old one stops working, so the frontend must save the new one.

## API List
| Kaam | Method | URL | Login? |
|---|---|---|---|
| Register | POST | /api/auth/register/ | Nahi |
| Login | POST | /api/auth/login/ | Nahi |
| Logout | POST | /api/auth/logout/ {"refresh": "..."} | Haan |
| Token refresh | POST | /api/auth/token/refresh/ | Nahi |
| Profile dekho/badlo | GET/PATCH | /api/me/ | Haan |
| Books list/search | GET | /api/books/?search=&genre= | Nahi |
| Book detail | GET | /api/books/<id>/ | Nahi |
| Clubs list | GET | /api/clubs/?search=&mine=true | Nahi |
| Club banao | POST | /api/clubs/ | Haan |
| Club detail/edit/delete | GET/PATCH/DELETE | /api/clubs/<id>/ | Edit: creator |
| Club join | POST | /api/clubs/<id>/join/ | Haan |
| Club leave | POST | /api/clubs/<id>/leave/ | Haan |
| Club members | GET | /api/clubs/<id>/members/ | Nahi |
| Discussions list/create | GET/POST | /api/clubs/<id>/discussions/ | POST: member |
| Discussion detail | GET/PATCH/DELETE | /api/discussions/<id>/ | Edit: author |
| Comments list/create | GET/POST | /api/discussions/<id>/comments/ | POST: member |
| Comment edit/delete | PATCH/DELETE | /api/comments/<id>/ | author |
| Reviews list/create | GET/POST | /api/books/<id>/reviews/ | POST: Haan |
| Review edit/delete | PATCH/DELETE | /api/reviews/<id>/ | owner |
| Recommend karo | POST | /api/recommendations/ | Haan |
| Recommendations dekho | GET | /api/recommendations/?box=received|sent|club&club=<id> | Haan |
| Reading list | GET | /api/reading-list/?status=reading | Haan |
| Book save | POST | /api/reading-list/ {"book": 1, "status": "want_to_read"} | Haan |
| Status badlo | PATCH | /api/reading-list/<book_id>/ {"status": "finished"} | Haan |
| Book hatao | DELETE | /api/reading-list/<book_id>/ | Haan |

status values: want_to_read, reading, finished

## Token kaise bhejte hain
Login ke baad `access` token milta hai. Har protected request ke headers mein:
    Authorization: Bearer <access token>

## Sample JSON
Club banana:      {"name": "Fiction Lovers", "description": "Novels discuss karte hain", "current_book": 1}
Discussion:       {"title": "Ending kaisi lagi?", "content": "Apni raye likhein"}
Comment:          {"content": "Mujhe pasand aayi"}
Review:           {"rating": 5, "text": "Zabardast book"}
Recommendation:   {"book": 2, "to_username": "ali", "message": "Ye parho!"}
                  ya club mein: {"book": 2, "club": 1, "message": "Is mahine ke liye"}
