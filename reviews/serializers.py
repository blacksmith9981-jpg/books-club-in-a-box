from django.contrib.auth.models import User
from rest_framework import serializers

from accounts.serializers import PublicUserSerializer
from books.serializers import BookSummarySerializer
from clubs.models import BookClub, Membership
from .models import Recommendation, Review


class ReviewSerializer(serializers.ModelSerializer):
    user = PublicUserSerializer(read_only=True)
    rating = serializers.IntegerField(min_value=1, max_value=5)
    text = serializers.CharField(max_length=2000, allow_blank=True, required=False)

    class Meta:
        model = Review
        fields = ["id", "book", "user", "rating", "text", "created_at"]
        read_only_fields = ["id", "book", "user", "created_at"]

    def validate_text(self, value):
        return value.strip()


class ClubSummarySerializer(serializers.ModelSerializer):
    class Meta:
        model = BookClub
        fields = ["id", "name"]


class RecommendationSerializer(serializers.ModelSerializer):
    from_user = PublicUserSerializer(read_only=True)
    to_user = PublicUserSerializer(read_only=True)
    to_username = serializers.CharField(write_only=True, required=False, allow_blank=True)
    book_detail = BookSummarySerializer(source="book", read_only=True)
    club_detail = ClubSummarySerializer(source="club", read_only=True)
    message = serializers.CharField(max_length=500, allow_blank=True, required=False)

    class Meta:
        model = Recommendation
        fields = [
            "id", "book", "book_detail", "from_user", "to_user", "to_username",
            "club", "club_detail", "message", "created_at",
        ]
        read_only_fields = ["id", "from_user", "to_user", "created_at"]

    def validate(self, attrs):
        request = self.context["request"]
        username = attrs.pop("to_username", "").strip()
        club = attrs.get("club")
        attrs["message"] = attrs.get("message", "").strip()

        if not username and not club:
            raise serializers.ValidationError("Choose a reader (to_username) or a club to recommend to.")
        if username:
            user = User.objects.filter(username__iexact=username).first()
            if user is None:
                raise serializers.ValidationError({"to_username": "No reader with this username."})
            if user == request.user:
                raise serializers.ValidationError({"to_username": "You cannot recommend a book to yourself."})
            attrs["to_user"] = user
        if club and not Membership.objects.filter(user=request.user, club=club).exists():
            raise serializers.ValidationError({"club": "You can only recommend to clubs you have joined."})
        return attrs
