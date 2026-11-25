from rest_framework import serializers

from accounts.serializers import PublicUserSerializer
from .models import Comment, Discussion


class DiscussionSerializer(serializers.ModelSerializer):
    author = PublicUserSerializer(read_only=True)
    comment_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Discussion
        fields = ["id", "club", "author", "title", "content", "comment_count", "created_at"]
        read_only_fields = ["id", "club", "author", "created_at"]


class CommentSerializer(serializers.ModelSerializer):
    author = PublicUserSerializer(read_only=True)

    class Meta:
        model = Comment
        fields = ["id", "discussion", "author", "content", "created_at"]
        read_only_fields = ["id", "discussion", "author", "created_at"]
