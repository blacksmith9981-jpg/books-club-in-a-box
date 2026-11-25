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
