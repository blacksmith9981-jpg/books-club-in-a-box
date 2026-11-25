from rest_framework import serializers

from accounts.serializers import PublicUserSerializer
from books.serializers import BookSummarySerializer
from .models import BookClub, Membership


class ClubSerializer(serializers.ModelSerializer):
    creator = PublicUserSerializer(read_only=True)
    current_book_detail = BookSummarySerializer(source="current_book", read_only=True)
    member_count = serializers.IntegerField(read_only=True)
    is_member = serializers.BooleanField(read_only=True)  # annotated in the view (no extra query per club)
    name = serializers.CharField(max_length=80)
    description = serializers.CharField(max_length=1000)

    class Meta:
        model = BookClub
        fields = [
            "id", "name", "description", "creator", "current_book", "current_book_detail",
            "member_count", "is_member", "created_at",
        ]
        read_only_fields = ["id", "creator", "created_at"]

    def validate_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Club name is required.")
        qs = BookClub.objects.filter(name__iexact=value)
        if self.instance is not None:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("A club with this name already exists.")
        return value

    def validate_description(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Description is required.")
        return value


class MemberSerializer(serializers.ModelSerializer):
    user = PublicUserSerializer(read_only=True)

    class Meta:
        model = Membership
        fields = ["user", "role", "joined_at"]
