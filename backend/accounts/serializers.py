from django.contrib.auth import password_validation
from django.contrib.auth.models import User, update_last_login
from rest_framework import serializers
from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.tokens import RefreshToken

from .models import Profile

USERNAME_HELP = "Use 2-40 letters, numbers, or @ . + - _ characters."


def clean_username(value, exclude_user=None):
    value = value.strip()
    if not 2 <= len(value) <= 40:
        raise serializers.ValidationError(USERNAME_HELP)
    qs = User.objects.filter(username__iexact=value)
    if exclude_user is not None:
        qs = qs.exclude(pk=exclude_user.pk)
    if qs.exists():
        raise serializers.ValidationError("This username is already taken.")
    return value


def clean_email(value, exclude_user=None):
    value = value.strip().lower()
    qs = User.objects.filter(email__iexact=value)
    if exclude_user is not None:
        qs = qs.exclude(pk=exclude_user.pk)
    if qs.exists():
        raise serializers.ValidationError("This email is already registered.")
    return value


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, style={"input_type": "password"})

    class Meta:
        model = User
        fields = ["id", "username", "email", "password"]
        extra_kwargs = {"email": {"required": True, "allow_blank": False}}

    def validate_username(self, value):
        return clean_username(value)

    def validate_email(self, value):
        return clean_email(value)

    def validate(self, attrs):
        # Django's validators: minimum length, common passwords, all-numeric, too similar to username/email.
        candidate = User(username=attrs.get("username", ""), email=attrs.get("email", ""))
        try:
            password_validation.validate_password(attrs["password"], candidate)
        except Exception as exc:  # django.core.exceptions.ValidationError
            raise serializers.ValidationError({"password": list(getattr(exc, "messages", [str(exc)]))})
        return attrs

    def create(self, validated_data):
        # create_user stores a salted PBKDF2 hash, never the plain password.
        return User.objects.create_user(**validated_data)


class EmailLoginSerializer(serializers.Serializer):
    """FR-02: log in with email + password. Returns JWT tokens and the user."""
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, style={"input_type": "password"})

    def validate(self, attrs):
        user = User.objects.filter(email__iexact=attrs["email"].strip()).first()
        # Same message whether the email or the password is wrong, so accounts can't be probed.
        if user is None or not user.is_active or not user.check_password(attrs["password"]):
            raise AuthenticationFailed("Invalid email or password.")
        refresh = RefreshToken.for_user(user)
        update_last_login(None, user)
        return {
            "refresh": str(refresh),
            "access": str(refresh.access_token),
            "user": UserSerializer(user).data,
        }


class UserSerializer(serializers.ModelSerializer):
    bio = serializers.CharField(required=False, allow_blank=True, max_length=500)
    interests = serializers.ListField(
        child=serializers.CharField(max_length=40), required=False, max_length=10,
    )

    class Meta:
        model = User
        fields = ["id", "username", "email", "first_name", "last_name", "bio", "interests", "date_joined"]
        read_only_fields = ["id", "date_joined"]

    def validate_username(self, value):
        return clean_username(value, exclude_user=self.instance)

    def validate_email(self, value):
        return clean_email(value, exclude_user=self.instance)

    def validate_interests(self, value):
        cleaned = []
        for item in value:
            item = item.strip()
            if item and item not in cleaned:
                cleaned.append(item)
        return cleaned

    def to_representation(self, instance):
        data = super().to_representation(instance)
        profile, _ = Profile.objects.get_or_create(user=instance)
        data["bio"] = profile.bio
        data["interests"] = profile.interests
        return data

    def update(self, instance, validated_data):
        bio = validated_data.pop("bio", None)
        interests = validated_data.pop("interests", None)
        instance = super().update(instance, validated_data)
        if bio is not None or interests is not None:
            profile, _ = Profile.objects.get_or_create(user=instance)
            if bio is not None:
                profile.bio = bio.strip()
            if interests is not None:
                profile.interests = interests
            profile.save()
        return instance


class PublicUserSerializer(serializers.ModelSerializer):
    """Shown to other users (email hidden)."""
    class Meta:
        model = User
        fields = ["id", "username"]
