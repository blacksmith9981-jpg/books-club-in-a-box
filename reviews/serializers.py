from django.contrib.auth.models import User
from rest_framework import serializers

from accounts.serializers import PublicUserSerializer
from clubs.models import Membership
from .models import Recommendation, Review


class ReviewSerializer(serializers.ModelSerializer):
    user = PublicUserSerializer(read_only=True)

    class Meta:
        model = Review
        fields = ["id", "book", "user", "rating", "text", "created_at"]
        read_only_fields = ["id", "book", "user", "created_at"]


class RecommendationSerializer(serializers.ModelSerializer):
    from_user = PublicUserSerializer(read_only=True)
    to_user = PublicUserSerializer(read_only=True)
    to_username = serializers.CharField(write_only=True, required=False, allow_blank=True)

    class Meta:
        model = Recommendation
        fields = ["id", "book", "from_user", "to_user", "to_username", "club", "message", "created_at"]
        read_only_fields = ["id", "from_user", "to_user", "created_at"]

    def validate(self, attrs):
        request = self.context["request"]
        username = attrs.pop("to_username", "").strip()
        club = attrs.get("club")

        if username:
            try:
                attrs["to_user"] = User.objects.get(username=username)
            except User.DoesNotExist:
                raise serializers.ValidationError({"to_username": "Is naam ka user nahi mila."})
        if club and not Membership.objects.filter(user=request.user, club=club).exists():
            raise serializers.ValidationError({"club": "Aap is club ke member nahi hain."})
        if not username and not club:
            raise serializers.ValidationError("Kisi user (to_username) ya club mein recommend karna zaroori hai.")
        return attrs
