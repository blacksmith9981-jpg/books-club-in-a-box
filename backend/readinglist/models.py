from django.conf import settings
from django.db import models


class ReadingListItem(models.Model):
    STATUS_CHOICES = [
        ("want_to_read", "Want to read"),
        ("reading", "Currently reading"),
        ("finished", "Finished"),
    ]

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="reading_list")
    book = models.ForeignKey("books.Book", on_delete=models.CASCADE, related_name="in_reading_lists")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="want_to_read")
    added_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("user", "book")
        ordering = ["-added_at"]

    def __str__(self):
        return f"{self.user.username}: {self.book.title}"


class ReadingProgress(models.Model):
    """Where a reader stopped in a free book: chapter number and how far down it (0.0 - 1.0)."""
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="reading_progress")
    book = models.ForeignKey("books.Book", on_delete=models.CASCADE, related_name="reading_progress")
    chapter = models.PositiveIntegerField(default=1)
    position = models.FloatField(default=0)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]
        constraints = [models.UniqueConstraint(fields=["user", "book"], name="unique_reading_progress")]

    def __str__(self):
        return f"{self.user.username}: {self.book.title} ch. {self.chapter}"
