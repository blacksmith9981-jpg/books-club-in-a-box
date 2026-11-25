from rest_framework import serializers

from accounts.serializers import PublicUserSerializer
from .models import BookClub, Membership


class ClubSerializer(serializers.ModelSerializer):
    creator = PublicUserSerializer(read_only=True)
    member_count = serializers.IntegerField(read_only=True)
    is_member = serializers.SerializerMethodField()

    class Meta:
        model = BookClub
        fields = ["id", "name", "description", "creator", "current_book", "member_count", "is_member", "created_at"]
        read_only_fields = ["id", "creator", "created_at"]

    def get_is_member(self, obj):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return False
        return obj.memberships.filter(user=request.user).exists()


class MemberSerializer(serializers.ModelSerializer):
    user = PublicUserSerializer(read_only=True)

    class Meta:
        model = Membership
        fields = ["user", "role", "joined_at"]
