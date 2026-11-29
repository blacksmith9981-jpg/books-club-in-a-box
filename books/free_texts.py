"""
Public-domain book texts for the in-site reader.

Source: Standard Ebooks (https://standardebooks.org), carefully proofread public-domain ebooks whose
editions are dedicated to the public domain (CC0). Each book's chapter files live on GitHub at
github.com/standardebooks/<repo>. We download them ONCE (fetch_free_texts command) into
books/data/texts/<repo>.json.gz, so the live site never depends on an outside server.

The HTML is reduced to a small safe set of tags (paragraphs, headings, italics, quotes, lists, line
breaks); every attribute, link, image and script is removed, so the reader can display it directly.
"""
import gzip
import html
import json
import re
import urllib.request
from html.parser import HTMLParser
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parent / "data"
TEXT_DIR = DATA_DIR / "texts"
FREE_BOOKS = DATA_DIR / "free_books.json"
RAW = "https://raw.githubusercontent.com/standardebooks/{repo}/master/src/epub/{path}"
USER_AGENT = "BooksClubInABox/1.0 (student project; one-time download)"

# Front and back matter that is not part of the book itself.
SKIP_FILES = {"titlepage", "imprint", "halftitlepage", "colophon", "uncopyright", "endnotes", "loi", "toc", "lot"}
ALLOWED = {"p", "h2", "h3", "h4", "h5", "h6", "em", "i", "b", "strong", "blockquote", "br", "hr", "ol", "ul", "li", "cite"}
HEADING_MAP = {"h1": "h2"}
DROP_WITH_CONTENT = {"script", "style", "head", "title", "img", "svg", "figure", "figcaption", "math", "nav"}
SHORT_WORDS = 40   # files shorter than this (e.g. "Book One") are joined to the next chapter


class _Cleaner(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.out, self.drop_depth, self.skip_stack = [], 0, []

    def handle_starttag(self, tag, attrs):
        tag = HEADING_MAP.get(tag, tag)
        attrs = dict(attrs)
        is_noteref = tag == "a" and "noteref" in (attrs.get("epub:type") or "")
        if self.drop_depth or tag in DROP_WITH_CONTENT or is_noteref:
            if tag not in ("br", "hr", "img"):
                self.drop_depth += 1
                self.skip_stack.append(tag)
            return
        if tag in ALLOWED:
            self.out.append(f"<{tag}>" if tag not in ("br", "hr") else f"<{tag}>")

    def handle_startendtag(self, tag, attrs):
        if not self.drop_depth and tag in ("br", "hr"):
            self.out.append(f"<{tag}>")

    def handle_endtag(self, tag):
        tag = HEADING_MAP.get(tag, tag)
        if self.drop_depth:
            if self.skip_stack and self.skip_stack[-1] == tag:
                self.skip_stack.pop()
                self.drop_depth -= 1
            return
        if tag in ALLOWED and tag not in ("br", "hr"):
            self.out.append(f"</{tag}>")

    def handle_data(self, data):
        if not self.drop_depth:
            self.out.append(html.escape(data, quote=False))


def clean_html(xhtml):
    """Keep only safe formatting tags (no attributes, links, images or scripts)."""
    body = re.search(r"<body[^>]*>(.*)</body>", xhtml, re.S | re.I)
    cleaner = _Cleaner()
    cleaner.feed(body.group(1) if body else xhtml)
    text = "".join(cleaner.out)
    text = re.sub(r"[ \t\r\f\v]*\n\s*", "\n", text)
    text = re.sub(r"<(p|li|h[2-6]|blockquote)>\s*</\1>", "", text)
    return text.strip()


def word_count(fragment):
    return len(re.sub(r"<[^>]+>", " ", fragment).split())


def _title_of(xhtml, fallback):
    match = re.search(r"<title>(.*?)</title>", xhtml, re.S | re.I)
    title = html.unescape(re.sub(r"\s+", " ", match.group(1)).strip()) if match else ""
    if re.fullmatch(r"[IVXLCDM]+|\d+", title):  # bare "IV" or "4" reads better as "Chapter IV"
        title = f"Chapter {title}"
    return title or fallback


def _get(repo, path):
    request = urllib.request.Request(RAW.format(repo=repo, path=path), headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=60) as response:
        return response.read().decode("utf-8")


def spine(opf):
    """Reading order of the book's text files, from content.opf."""
    manifest = dict(re.findall(r'<item[^>]*?href="([^"]+)"[^>]*?id="([^"]+)"', opf))  # href -> id
    by_id = {item_id: href for href, item_id in manifest.items()}
    by_id.update({item_id: href for item_id, href in re.findall(r'<item[^>]*?id="([^"]+)"[^>]*?href="([^"]+)"', opf)})
    order = re.findall(r'<itemref[^>]*idref="([^"]+)"', opf)
    return [by_id[item_id] for item_id in order if item_id in by_id and by_id[item_id].endswith(".xhtml")]


def build_chapters(files):
    """files: [(name, xhtml)] in reading order -> [{"title", "html", "words"}]; short part-titles join the next chapter."""
    chapters, carry = [], ""
    for name, xhtml in files:
        stem = Path(name).stem
        if stem in SKIP_FILES:
            continue
        body = clean_html(xhtml)
        if not body:
            continue
        if word_count(body) < SHORT_WORDS and stem not in ("dedication", "epigraph"):
            carry += body + "\n"
            continue
        content = carry + body
        carry = ""
        chapters.append({"title": _title_of(xhtml, stem.replace("-", " ").title()), "html": content, "words": word_count(content)})
    if carry and chapters:
        chapters[-1]["html"] += "\n" + carry
    return chapters


def fetch_book(repo):
    opf = _get(repo, "content.opf")
    files = [(href, _get(repo, href)) for href in spine(opf)]
    return {
        "repo": repo,
        "source_url": f"https://standardebooks.org/ebooks/{repo.replace('_', '/')}",
        "license": "Public domain (Standard Ebooks, CC0 1.0)",
        "chapters": build_chapters(files),
    }


def text_path(repo):
    return TEXT_DIR / f"{repo}.json.gz"


def save_book(data):
    TEXT_DIR.mkdir(parents=True, exist_ok=True)
    with gzip.open(text_path(data["repo"]), "wt", encoding="utf-8") as handle:
        json.dump(data, handle, ensure_ascii=False, separators=(",", ":"))


def load_saved(repo):
    path = text_path(repo)
    if not path.exists():
        return None
    with gzip.open(path, "rt", encoding="utf-8") as handle:
        return json.load(handle)


def free_book_list():
    """[{"title", "repo"}] from books/data/free_books.json."""
    return json.loads(FREE_BOOKS.read_text(encoding="utf-8"))


def load_into_database(log=print):
    """Create Chapter rows for every downloaded text whose book is in the catalog. Safe to re-run."""
    from django.db import transaction
    from .models import Book, Chapter

    loaded = skipped = 0
    for entry in free_book_list():
        data = load_saved(entry["repo"])
        book = Book.objects.filter(title__iexact=entry["title"]).first()
        if not data or not book:
            log(f"  skipped {entry['title']} ({'no downloaded text' if not data else 'not in catalog'})")
            continue
        words = sum(chapter["words"] for chapter in data["chapters"])
        if book.free_words == words and book.chapters.count() == len(data["chapters"]):
            skipped += 1
            continue
        with transaction.atomic():
            book.chapters.all().delete()
            Chapter.objects.bulk_create([
                Chapter(book=book, number=index, title=chapter["title"][:255], content=chapter["html"], words=chapter["words"])
                for index, chapter in enumerate(data["chapters"], 1)
            ])
            book.free_source_url = data["source_url"]
            book.free_words = words
            book.save(update_fields=["free_source_url", "free_words"])
        loaded += 1
    return loaded, skipped
