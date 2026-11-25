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
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["title"]
        indexes = [models.Index(fields=["genre"]), models.Index(fields=["author"])]

    def __str__(self):
        return f"{self.title} - {self.author}"
