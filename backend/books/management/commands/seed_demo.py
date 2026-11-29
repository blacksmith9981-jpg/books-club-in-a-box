"""
Demo community content so the site is not empty during a presentation.

    python manage.py seed_demo            # add (safe to run again)
    python manage.py seed_demo --remove   # delete every demo reader and everything they wrote

Demo readers have NO usable password: nobody can sign in as them.
Run `seed_books` first (the clubs reference catalog books by title).
"""
from django.contrib.auth.models import User
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from accounts.models import Profile
from books.models import Book
from clubs.models import BookClub, Membership
from discussions.models import Comment, Discussion
from reviews.models import Review

READERS = {
    "demo_amna": ("Reads the classics with a pencil in hand.", ["Classics", "Romance"]),
    "demo_bilal": ("Late-night reader of anything strange.", ["Gothic & Horror", "Science Fiction"]),
    "demo_sara": ("Slow reader, fast note-taker.", ["Literary Fiction", "Poetry"]),
    "demo_omar": ("History, essays, and the occasional dragon.", ["Nonfiction & History", "Fantasy"]),
}

CLUBS = [
    {
        "name": "The Classics Circle", "creator": "demo_amna", "book": "Pride and Prejudice",
        "members": ["demo_sara", "demo_omar"],
        "description": "Old books, fresh perspectives. A welcoming circle for revisiting the stories that shaped our shelves.",
        "discussions": [
            ("demo_amna", "When did your first impression of a character change?",
             "For me it was Darcy's letter. Everything before it reads differently the second time.",
             [("demo_sara", "Same. And Elizabeth's 'till this moment I never knew myself' hits harder than I remembered."),
              ("demo_omar", "I changed my mind about Charlotte Lucas. Her choice feels practical now, not sad.")]),
            ("demo_sara", "", "Is Mr Bennet a good father? He is funny, but he leaves a lot undone.",
             [("demo_amna", "Funny and absent. Lydia's story is partly his fault.")]),
        ],
    },
    {
        "name": "Slow Pages Society", "creator": "demo_sara", "book": "To the Lighthouse",
        "members": ["demo_amna"],
        "description": "For readers who underline sentences and linger over a page. Read slowly, notice more, and bring your questions.",
        "discussions": [
            ("demo_sara", "Which passage made you pause and read it again?",
             "'Time Passes' — ten years in a few pages. I read it three times.",
             [("demo_amna", "The brackets announcing deaths are so quiet they are almost cruel.")]),
        ],
    },
    {
        "name": "After Dark Readers", "creator": "demo_bilal", "book": "Frankenstein",
        "members": ["demo_omar", "demo_sara"],
        "description": "Strange worlds and difficult questions. Explore the human stories behind literature's most haunting creations.",
        "discussions": [
            ("demo_bilal", "Who carries responsibility for the creature's loneliness?",
             "Victor runs the moment the creature opens its eyes. Is everything after that on him?",
             [("demo_omar", "Mostly, yes. But the cottagers' reaction shows the whole society would have rejected him."),
              ("demo_sara", "The creature still chooses to kill. Both can be true.")]),
            ("demo_bilal", "", "Next month: should we read Dracula or The Haunting of Hill House?",
             [("demo_omar", "Hill House. Shorter, and I have never read Shirley Jackson.")]),
        ],
    },
    {
        "name": "The Marginalia Society", "creator": "demo_omar", "book": "Sapiens",
        "members": ["demo_bilal"],
        "description": "Big ideas, argued politely. Nonfiction that makes us question how we got here.",
        "discussions": [
            ("demo_omar", "Was the agricultural revolution a mistake?",
             "Harari calls it history's biggest fraud. Convincing, or too neat?",
             [("demo_bilal", "Too neat, but a useful provocation for a discussion.")]),
        ],
    },
    {
        "name": "Future Tense", "creator": "demo_bilal", "book": "Dune",
        "members": ["demo_omar"],
        "description": "Science fiction for people who like their futures complicated.",
        "discussions": [
            ("demo_bilal", "", "First 100 pages of Dune: overwhelming or immersive?",
             [("demo_omar", "Overwhelming until the dinner scene, then I could not stop.")]),
        ],
    },
    {
        "name": "Slow Sundays", "creator": "demo_sara", "book": "The Remains of the Day",
        "members": [],
        "description": "One quiet book at a time, one chapter each Sunday.",
        "discussions": [],
    },
]

REVIEWS = [
    ("demo_amna", "Pride and Prejudice", 5, "Sharper and funnier every time I reread it."),
    ("demo_sara", "Pride and Prejudice", 4, "Wonderful dialogue; the middle drags a little for me."),
    ("demo_bilal", "Frankenstein", 5, "Far sadder and more thoughtful than the films suggest."),
    ("demo_omar", "Frankenstein", 4, "The frame story took a while to grow on me."),
    ("demo_sara", "To the Lighthouse", 4, "Demanding, but some pages are unforgettable."),
    ("demo_omar", "Sapiens", 3, "Entertaining overview, though some claims feel overstated."),
    ("demo_bilal", "Dune", 4, "Dense world-building that pays off."),
    ("demo_amna", "Jane Eyre", 5, "Jane's voice is fierce and modern."),
    ("demo_omar", "The Hobbit", 4, "Charming; the ending is quieter than I expected."),
    ("demo_sara", "The Remains of the Day", 5, "Restraint used as a storytelling tool. Heartbreaking."),
]


class Command(BaseCommand):
    help = "Adds (or with --remove deletes) demo readers, clubs, discussions and reviews."

    def add_arguments(self, parser):
        parser.add_argument("--remove", action="store_true", help="Delete all demo readers and their content.")

    @transaction.atomic
    def handle(self, *args, **options):
        if options["remove"]:
            deleted, _ = User.objects.filter(username__in=READERS).delete()
            self.stdout.write(self.style.SUCCESS(f"Demo content removed ({deleted} rows)."))
            return

        def book(title):
            found = Book.objects.filter(title__iexact=title).first()
            if not found:
                raise CommandError(f"Book '{title}' not found. Run `python manage.py seed_books` first.")
            return found

        users = {}
        for username, (bio, interests) in READERS.items():
            user, created = User.objects.get_or_create(username=username, defaults={"email": f"{username}@example.invalid"})
            if created:
                user.set_unusable_password()
                user.save()
            Profile.objects.update_or_create(user=user, defaults={"bio": bio, "interests": interests})
            users[username] = user

        clubs_added = posts_added = 0
        for spec in CLUBS:
            club, created = BookClub.objects.get_or_create(
                name=spec["name"],
                defaults={"creator": users[spec["creator"]], "description": spec["description"], "current_book": book(spec["book"])},
            )
            if created:
                clubs_added += 1
            if club.creator.username not in READERS:
                continue  # a real user owns a club with this name; never touch it
            Membership.objects.get_or_create(user=club.creator, club=club, defaults={"role": "admin"})
            for member in spec["members"]:
                Membership.objects.get_or_create(user=users[member], club=club)
            for author, title, content, replies in spec["discussions"]:
                discussion, created = Discussion.objects.get_or_create(
                    club=club, author=users[author], content=content, defaults={"title": title})
                if created:
                    posts_added += 1
                for reply_author, text in replies:
                    Comment.objects.get_or_create(discussion=discussion, author=users[reply_author], content=text)

        for username, title, rating, text in REVIEWS:
            Review.objects.get_or_create(user=users[username], book=book(title), defaults={"rating": rating, "text": text})

        self.stdout.write(self.style.SUCCESS(
            f"Demo content ready: {len(users)} demo readers, {clubs_added} new clubs, {posts_added} new discussions."
        ))
