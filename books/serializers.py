from rest_framework import serializers
from .models import Book


class BookSerializer(serializers.ModelSerializer):
    avg_rating = serializers.FloatField(read_only=True)
    review_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Book
        fields = [
            "id", "title", "author", "genre", "description",
            "cover_url", "published_year", "avg_rating", "review_count",
        ]
