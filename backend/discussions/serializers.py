from rest_framework import serializers

from accounts.serializers import PublicUserSerializer
from .models import Comment, Discussion


def required_text(value, label):
    value = value.strip()
    if not value:
        raise serializers.ValidationError(f"{label} cannot be empty.")
    return value


class DiscussionSerializer(serializers.ModelSerializer):
    author = PublicUserSerializer(read_only=True)
    comment_count = serializers.IntegerField(read_only=True, default=0)
    like_count = serializers.IntegerField(read_only=True, default=0)
    liked = serializers.BooleanField(read_only=True, default=False)
    last_activity = serializers.DateTimeField(read_only=True, default=None)
    title = serializers.CharField(max_length=200, required=False, allow_blank=True)
    content = serializers.CharField(max_length=2000)

    class Meta:
        model = Discussion
        fields = ["id", "club", "author", "title", "content", "comment_count", "like_count", "liked",
                  "last_activity", "created_at", "updated_at"]
        read_only_fields = ["id", "club", "author", "created_at", "updated_at"]

    def validate_title(self, value):
        return value.strip()

    def validate_content(self, value):
        return required_text(value, "Discussion")


class CommentSerializer(serializers.ModelSerializer):
    author = PublicUserSerializer(read_only=True)
    content = serializers.CharField(max_length=1000)
    like_count = serializers.IntegerField(read_only=True, default=0)
    liked = serializers.BooleanField(read_only=True, default=False)

    class Meta:
        model = Comment
        fields = ["id", "discussion", "author", "content", "like_count", "liked", "created_at", "updated_at"]
        read_only_fields = ["id", "discussion", "author", "created_at", "updated_at"]

    def validate_content(self, value):
        return required_text(value, "Comment")
