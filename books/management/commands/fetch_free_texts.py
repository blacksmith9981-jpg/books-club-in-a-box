"""
ONE-TIME download of the public-domain texts listed in books/data/free_books.json
from Standard Ebooks (GitHub) into books/data/texts/. Developers only: the files are
committed, so normal setup and the live site never need this command.

    python manage.py fetch_free_texts            # download books not downloaded yet
    python manage.py fetch_free_texts --force    # download everything again
"""
from django.core.management.base import BaseCommand

from books import free_texts


class Command(BaseCommand):
    help = "Download public-domain book texts (Standard Ebooks) into books/data/texts/."

    def add_arguments(self, parser):
        parser.add_argument("--force", action="store_true", help="re-download books already saved")
        parser.add_argument("--only", help="download just this repo name")

    def handle(self, *args, **options):
        for entry in free_texts.free_book_list():
            repo = entry["repo"]
            if options["only"] and repo != options["only"]:
                continue
            if free_texts.text_path(repo).exists() and not options["force"]:
                continue
            try:
                data = free_texts.fetch_book(repo)
            except Exception as exc:  # keep going; report at the end of the line
                self.stdout.write(self.style.ERROR(f"FAILED {entry['title']}: {exc}"))
                continue
            free_texts.save_book(data)
            words = sum(chapter["words"] for chapter in data["chapters"])
            self.stdout.write(f"{entry['title']}: {len(data['chapters'])} chapters, {words:,} words")
        self.stdout.write(self.style.SUCCESS("Done."))
