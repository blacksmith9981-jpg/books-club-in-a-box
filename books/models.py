from django.db import models


class Book(models.Model):
    SOURCE_CHOICES = [
        ("catalog", "Seed catalog"),
        ("google", "Google Books"),
        ("manual", "Added by admin"),
    ]

    title = models.CharField(max_length=255)
    author = models.CharField(max_length=255)
    genre = models.CharField(max_length=100, blank=True)
    description = models.TextField(blank=True)
    cover_url = models.URLField(blank=True, max_length=500)
    published_year = models.IntegerField(null=True, blank=True)  # negative = BC (e.g. The Odyssey)
    isbn = models.CharField(max_length=13, blank=True, db_index=True)
    # External reference only; the local integer id stays the primary key.
    google_volume_id = models.CharField(max_length=40, unique=True, null=True, blank=True)
    source = models.CharField(max_length=10, choices=SOURCE_CHOICES, default="manual")
    # Public-domain full text for the in-site reader (filled by seed_books from books/data/texts/).
    free_source_url = models.URLField(blank=True, max_length=300)
    free_words = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["title"]
        indexes = [models.Index(fields=["genre"]), models.Index(fields=["author"])]

    def __str__(self):
        return f"{self.title} - {self.author}"

    @property
    def free_to_read(self):
        return bool(self.free_source_url)


class Chapter(models.Model):
    """One chapter of a public-domain book. `content` is pre-cleaned HTML (see books/free_texts.py)."""
    book = models.ForeignKey(Book, on_delete=models.CASCADE, related_name="chapters")
    number = models.PositiveIntegerField()  # 1, 2, 3 ... in reading order
    title = models.CharField(max_length=255)
    content = models.TextField()
    words = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["book", "number"]
        constraints = [models.UniqueConstraint(fields=["book", "number"], name="unique_chapter_number")]

    def __str__(self):
        return f"{self.book.title}: {self.title}"
