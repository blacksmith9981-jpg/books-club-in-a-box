from django.contrib.auth.models import User
from rest_framework import serializers

from .models import Profile


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)

    class Meta:
        model = User
        fields = ["id", "username", "email", "password"]
        extra_kwargs = {"email": {"required": True}}

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("Ye email pehle se registered hai.")
        return value

    def create(self, validated_data):
        # create_user password ko hash karke save karta hai
        return User.objects.create_user(**validated_data)


class UserSerializer(serializers.ModelSerializer):
    bio = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model = User
        fields = ["id", "username", "email", "first_name", "last_name", "bio"]
        read_only_fields = ["id", "username"]

    def to_representation(self, instance):
        data = super().to_representation(instance)
        profile, _ = Profile.objects.get_or_create(user=instance)
        data["bio"] = profile.bio
        return data

    def update(self, instance, validated_data):
        bio = validated_data.pop("bio", None)
        instance = super().update(instance, validated_data)
        if bio is not None:
            profile, _ = Profile.objects.get_or_create(user=instance)
            profile.bio = bio
            profile.save()
        return instance


class PublicUserSerializer(serializers.ModelSerializer):
    """Doosre users ko dikhane ke liye (email hide)."""
    class Meta:
        model = User
        fields = ["id", "username"]
