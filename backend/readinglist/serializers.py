from rest_framework import serializers

from books.serializers import BookSummarySerializer
from .models import ReadingListItem, ReadingProgress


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


class ReadingProgressSerializer(serializers.ModelSerializer):
    book_detail = BookSummarySerializer(source="book", read_only=True)
    total_chapters = serializers.SerializerMethodField()
    chapter_title = serializers.SerializerMethodField()

    class Meta:
        model = ReadingProgress
        fields = ["book", "book_detail", "chapter", "chapter_title", "total_chapters", "position", "updated_at"]
        read_only_fields = ["book", "updated_at"]

    def get_total_chapters(self, item):
        return item.book.chapters.count()

    def get_chapter_title(self, item):
        chapter = item.book.chapters.filter(number=item.chapter).only("title").first()
        return chapter.title if chapter else ""

    def validate_position(self, value):
        if not 0 <= value <= 1:
            raise serializers.ValidationError("Position must be between 0 and 1.")
        return value

    def validate_chapter(self, value):
        if not self.context["book"].chapters.filter(number=value).exists():
            raise serializers.ValidationError("This chapter does not exist.")
        return value
