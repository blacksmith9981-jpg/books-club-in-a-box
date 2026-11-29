from rest_framework import serializers
from .models import Book


def reading_minutes(book):
    return round(book.free_words / 250) if book.free_words else 0  # about 250 words a minute


class BookSerializer(serializers.ModelSerializer):
    avg_rating = serializers.FloatField(read_only=True)
    review_count = serializers.IntegerField(read_only=True)
    free_to_read = serializers.BooleanField(read_only=True)
    reading_minutes = serializers.SerializerMethodField()

    def get_reading_minutes(self, book):
        return reading_minutes(book)

    class Meta:
        model = Book
        fields = [
            "id", "title", "author", "genre", "description", "cover_url",
            "published_year", "isbn", "google_volume_id", "source",
            "avg_rating", "review_count", "free_to_read", "reading_minutes",
        ]


class BookSummarySerializer(serializers.ModelSerializer):
    """Small nested version used inside clubs, recommendations and reading lists."""
    free_to_read = serializers.BooleanField(read_only=True)

    class Meta:
        model = Book
        fields = ["id", "title", "author", "genre", "cover_url", "published_year", "free_to_read"]


class ExternalBookSerializer(serializers.Serializer):
    """A Google Books search result (not yet saved locally)."""
    google_volume_id = serializers.CharField()
    title = serializers.CharField()
    author = serializers.CharField()
    genre = serializers.CharField(allow_blank=True)
    description = serializers.CharField(allow_blank=True)
    cover_url = serializers.CharField(allow_blank=True)
    published_year = serializers.IntegerField(allow_null=True)
    isbn = serializers.CharField(allow_blank=True)
    local_id = serializers.IntegerField(allow_null=True)


class ImportBookSerializer(serializers.Serializer):
    google_volume_id = serializers.CharField(max_length=40)
