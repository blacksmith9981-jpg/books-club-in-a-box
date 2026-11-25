import json
from pathlib import Path

from django.core.management.base import BaseCommand
from django.db import transaction

from books.models import Book

CATALOG = Path(__file__).resolve().parents[2] / "data" / "catalog.json"


def cover_for(isbn):
    return f"https://covers.openlibrary.org/b/isbn/{isbn}-L.jpg" if isbn else ""


class Command(BaseCommand):
    help = "Loads the book catalog (books/data/catalog.json). Safe to run repeatedly."

    @transaction.atomic
    def handle(self, *args, **options):
        entries = json.loads(CATALOG.read_text(encoding="utf-8"))
        created = updated = 0
        for entry in entries:
            fields = {
                "author": entry["author"],
                "genre": entry["genre"],
                "description": entry["description"],
                "published_year": entry.get("published_year"),
                "isbn": entry.get("isbn", ""),
                "cover_url": cover_for(entry.get("isbn")),
                "source": "catalog",
            }
            # Match on title so re-running (or upgrading an older seed) never duplicates.
            book = Book.objects.filter(title__iexact=entry["title"]).first()
            if book:
                for name, value in fields.items():
                    setattr(book, name, value)
                book.save()
                updated += 1
            else:
                Book.objects.create(title=entry["title"], **fields)
                created += 1
        self.stdout.write(self.style.SUCCESS(f"Catalog loaded: {created} new, {updated} updated, {Book.objects.count()} total."))
