from rest_framework import serializers

from books.serializers import BookSerializer
from .models import ReadingListItem


class ReadingListItemSerializer(serializers.ModelSerializer):
    book_detail = BookSerializer(source="book", read_only=True)

    class Meta:
        model = ReadingListItem
        fields = ["id", "book", "book_detail", "status", "added_at"]
        read_only_fields = ["id", "added_at"]
        validators = []  # duplicate check hum view mein khud karte hain

    def validate_book(self, value):
        user = self.context["request"].user
        if self.instance is None and ReadingListItem.objects.filter(user=user, book=value).exists():
            raise serializers.ValidationError("Ye book pehle se aapki reading list mein hai.")
        return value
