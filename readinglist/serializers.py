from rest_framework import serializers

from books.serializers import BookSummarySerializer
from .models import ReadingListItem


class ReadingListItemSerializer(serializers.ModelSerializer):
    book_detail = BookSummarySerializer(source="book", read_only=True)

    class Meta:
        model = ReadingListItem
        fields = ["id", "book", "book_detail", "status", "added_at"]
        read_only_fields = ["id", "added_at"]
        validators = []  # duplicate check is done below with a friendly message

    def validate_book(self, value):
        if self.instance is not None:
            if value != self.instance.book:
                raise serializers.ValidationError("The book of a saved item cannot be changed. Remove it and add another.")
            return value
        user = self.context["request"].user
        if ReadingListItem.objects.filter(user=user, book=value).exists():
            raise serializers.ValidationError("This book is already on your reading list.")
        return value
