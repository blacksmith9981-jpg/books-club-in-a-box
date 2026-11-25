from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class Review(models.Model):
    book = models.ForeignKey("books.Book", on_delete=models.CASCADE, related_name="reviews")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="reviews")
    rating = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    text = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("book", "user")  # ek user ek book par ek hi review de sakta hai
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.user.username} -> {self.book.title} ({self.rating})"


class Recommendation(models.Model):
    from_user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="sent_recommendations")
    to_user = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.CASCADE,
                                related_name="received_recommendations")
    club = models.ForeignKey("clubs.BookClub", null=True, blank=True, on_delete=models.CASCADE,
                             related_name="recommendations")
    book = models.ForeignKey("books.Book", on_delete=models.CASCADE, related_name="recommendations")
    message = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.from_user.username} recommends {self.book.title}"
