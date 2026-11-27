"""
Small adapter around the public Google Books API (https://developers.google.com/books).

- Uses only the Python standard library (no extra package).
- Reads an optional free API key from the GOOGLE_BOOKS_API_KEY environment variable.
  Without a key Google may refuse requests (quota 0), which we report as "unavailable".
- Never raises raw network errors to the views: everything becomes GoogleBooksError.
"""
import html
import json
import os
import re
import urllib.error
import urllib.parse
import urllib.request

API_URL = "https://www.googleapis.com/books/v1/volumes"
TIMEOUT_SECONDS = 6
VOLUME_ID_RE = re.compile(r"^[A-Za-z0-9_-]{1,40}$")


class GoogleBooksError(Exception):
    """Google Books could not be reached or refused the request."""


def _get(url):
    key = os.environ.get("GOOGLE_BOOKS_API_KEY")
    if key:
        url += ("&" if "?" in url else "?") + urllib.parse.urlencode({"key": key})
    request = urllib.request.Request(url, headers={"User-Agent": "BooksClubInABox/1.0"})
    try:
        with urllib.request.urlopen(request, timeout=TIMEOUT_SECONDS) as response:
            return json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        raise GoogleBooksError(f"Google Books returned HTTP {exc.code}") from exc
    except (urllib.error.URLError, TimeoutError, ValueError) as exc:
        raise GoogleBooksError("Google Books could not be reached") from exc


def _year(date_text):
    match = re.match(r"^(\d{4})", date_text or "")
    return int(match.group(1)) if match else None


def _isbn(identifiers):
    by_type = {item.get("type"): item.get("identifier", "") for item in identifiers or []}
    return by_type.get("ISBN_13") or by_type.get("ISBN_10") or ""


def _cover(image_links):
    url = (image_links or {}).get("thumbnail") or (image_links or {}).get("smallThumbnail") or ""
    # https only, and without Google's "page curl" effect on the thumbnail.
    return url.replace("http://", "https://", 1).replace("&edge=curl", "")


TAG_RE = re.compile(r"<[^>]+>")
BREAK_RE = re.compile(r"(?i)<\s*(br|/p|/div|/li)\s*/?>")


def _plain_text(text):
    """Google sends descriptions as HTML; keep the words, drop the tags."""
    text = BREAK_RE.sub("\n", text or "")
    text = html.unescape(TAG_RE.sub("", text))
    lines = [" ".join(line.split()) for line in text.splitlines()]
    return "\n".join(line for line in lines if line)


def _genre(categories):
    """'Fiction / Romance / General' -> 'Fiction' (keeps the genre list short)."""
    first = (categories or [""])[0]
    return first.split("/")[0].strip()


def normalize(volume):
    """Convert one Google volume into the fields our Book model uses."""
    info = volume.get("volumeInfo", {})
    return {
        "google_volume_id": volume.get("id", ""),
        "title": (info.get("title") or "Untitled")[:255],
        "author": ", ".join(info.get("authors") or ["Unknown author"])[:255],
        "genre": _genre(info.get("categories"))[:100],
        "description": _plain_text(info.get("description"))[:4000],
        "cover_url": _cover(info.get("imageLinks"))[:500],
        "published_year": _year(info.get("publishedDate")),
        "isbn": _isbn(info.get("industryIdentifiers"))[:13],
    }


def search(query, limit=20):
    params = urllib.parse.urlencode({
        "q": query, "printType": "books", "langRestrict": "en", "maxResults": max(1, min(limit, 40)),
    })
    data = _get(f"{API_URL}?{params}")
    return [normalize(item) for item in data.get("items", []) if item.get("id")]


def get_volume(volume_id):
    if not VOLUME_ID_RE.match(volume_id or ""):
        raise ValueError("Invalid Google volume id.")
    return normalize(_get(f"{API_URL}/{urllib.parse.quote(volume_id)}"))


# --- Reading previews (Google's embedded viewer) -------------------------------------------

VIEW_RANK = {"ALL_PAGES": 2, "PARTIAL": 1}


def _preview_of(volume):
    access = volume.get("accessInfo", {})
    rank = VIEW_RANK.get(access.get("viewability"), 0) if access.get("embeddable") else 0
    return rank, {
        "available": rank > 0,
        "full_view": rank == 2,
        "volume_id": volume.get("id", ""),
    }


def _same_title(volume, title):
    found = (volume.get("volumeInfo", {}).get("title") or "").casefold()
    wanted = title.casefold()
    return found.startswith(wanted) or wanted.startswith(found)


def find_preview(title, author, isbn="", volume_id=""):
    """
    Best readable edition for a book: {"available", "full_view", "volume_id"}.
    Tries the known Google volume, then the ISBN, then title + author, and prefers
    full view (public-domain books) over a partial preview.
    """
    candidates = []
    if volume_id and VOLUME_ID_RE.match(volume_id):
        candidates.append(_get(f"{API_URL}/{urllib.parse.quote(volume_id)}"))
    first_author = author.split(",")[0].strip()
    surname = (first_author.split() or [""])[-1]
    queries = ([f"isbn:{isbn}"] if isbn else []) + [
        f'intitle:"{title}" inauthor:"{first_author}"',
        f'intitle:"{title}" inauthor:{surname}',
    ]
    failure = None
    for query in queries:
        params = {"q": query, "printType": "books", "maxResults": 20}
        try:
            items = _get(f"{API_URL}?{urllib.parse.urlencode(params)}").get("items", [])
        except GoogleBooksError as exc:  # one busy moment should not lose editions already found
            failure = exc
            continue
        candidates += [item for item in items if query.startswith("isbn:") or _same_title(item, title)]
        if any(_preview_of(item)[0] == 2 for item in candidates):
            break
    if failure and not candidates:
        raise failure
    best = max((_preview_of(item) for item in candidates), key=lambda pair: pair[0], default=(0, None))
    return best[1] if best[0] else {"available": False, "full_view": False, "volume_id": ""}
