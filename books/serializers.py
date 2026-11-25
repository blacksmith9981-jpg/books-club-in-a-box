from rest_framework import serializers
from .models import Book


class BookSerializer(serializers.ModelSerializer):
    avg_rating = serializers.FloatField(read_only=True)
    review_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Book
        fields = [
            "id", "title", "author", "genre", "description", "cover_url",
            "published_year", "isbn", "google_volume_id", "source",
            "avg_rating", "review_count",
        ]


class BookSummarySerializer(serializers.ModelSerializer):
    """Small nested version used inside clubs, recommendations and reading lists."""
    class Meta:
        model = Book
        fields = ["id", "title", "author", "genre", "cover_url", "published_year"]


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
