from django.core.management.base import BaseCommand
from books.models import Book

SAMPLE = [
    ("The Alchemist", "Paulo Coelho", "Fiction", "Ek charwaha apne khwab ki talaash mein nikalta hai.", 1988),
    ("Atomic Habits", "James Clear", "Self-Help", "Chhoti aadaton se bari tabdeeli.", 2018),
    ("1984", "George Orwell", "Dystopian", "Ek surveillance state ki kahani.", 1949),
    ("Pride and Prejudice", "Jane Austen", "Romance", "Elizabeth Bennet aur Mr. Darcy ki kahani.", 1813),
    ("The Hobbit", "J.R.R. Tolkien", "Fantasy", "Bilbo Baggins ka safar.", 1937),
    ("Sapiens", "Yuval Noah Harari", "History", "Insaan ki tareekh ka mukhtasar jaiza.", 2011),
    ("To Kill a Mockingbird", "Harper Lee", "Classic", "Insaaf aur nasli imtiyaz par kahani.", 1960),
    ("The Kite Runner", "Khaled Hosseini", "Fiction", "Dosti, gunah aur maafi.", 2003),
]


class Command(BaseCommand):
    help = "Sample books database mein daalta hai"

    def handle(self, *args, **options):
        created = 0
        for title, author, genre, desc, year in SAMPLE:
            _, was_created = Book.objects.get_or_create(
                title=title,
                defaults={"author": author, "genre": genre, "description": desc, "published_year": year},
            )
            created += was_created
        self.stdout.write(self.style.SUCCESS(f"{created} nayi books add hui."))
