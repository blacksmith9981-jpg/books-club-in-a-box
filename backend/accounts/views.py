from django.contrib.auth.models import User
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from books.serializers import BookSummarySerializer
from clubs.models import Membership
from readinglist.models import ReadingListItem
from .models import Profile
from .serializers import EmailLoginSerializer, RegisterSerializer, UserSerializer


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]
    authentication_classes = []


class LoginView(APIView):
    """POST /api/auth/login/ {"email", "password"} -> {"access", "refresh", "user"}"""
    permission_classes = [permissions.AllowAny]
    authentication_classes = []  # ignore any stale token the browser still sends

    def get_authenticate_header(self, request):
        # Makes failed logins return 401 Unauthorized (not 403) even without auth classes.
        return 'Bearer realm="api"'

    def post(self, request):
        serializer = EmailLoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response(serializer.validated_data)


class LogoutView(APIView):
    """Blacklists the refresh token so it can never be used again."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        token = request.data.get("refresh")
        if not token:
            return Response({"detail": "A refresh token is required."}, status=status.HTTP_400_BAD_REQUEST)
        try:
            refresh = RefreshToken(token)
            if str(refresh.get("user_id")) != str(request.user.pk):
                return Response({"detail": "This token belongs to another account."}, status=status.HTTP_400_BAD_REQUEST)
            refresh.blacklist()
        except TokenError:
            return Response({"detail": "Token is invalid or expired."}, status=status.HTTP_400_BAD_REQUEST)
        return Response({"detail": "Logged out."}, status=status.HTTP_200_OK)


class ReaderProfileView(APIView):
    """GET /api/readers/<username>/  Public reader page: never includes the email address."""
    permission_classes = [permissions.AllowAny]

    def get(self, request, username):
        user = get_object_or_404(User, username__iexact=username, is_active=True)
        profile, _ = Profile.objects.get_or_create(user=user)
        shelf = ReadingListItem.objects.filter(user=user)
        reviews = user.reviews.select_related("book").order_by("-created_at")
        memberships = (Membership.objects.filter(user=user).select_related("club__current_book")
                       .order_by("-joined_at"))
        return Response({
            "id": user.id,
            "username": user.username,
            "bio": profile.bio,
            "interests": profile.interests,
            "date_joined": user.date_joined,
            "stats": {
                "shelf": shelf.count(),
                "finished": shelf.filter(status="finished").count(),
                "reviews": reviews.count(),
                "clubs": memberships.count(),
            },
            "currently_reading": BookSummarySerializer(
                [item.book for item in shelf.filter(status="reading").select_related("book")[:8]], many=True).data,
            "clubs": [{
                "id": m.club.id, "name": m.club.name, "role": m.role,
                "current_book": BookSummarySerializer(m.club.current_book).data if m.club.current_book else None,
            } for m in memberships[:12]],
            "recent_reviews": [{
                "id": r.id, "rating": r.rating, "text": r.text, "created_at": r.created_at,
                "book": BookSummarySerializer(r.book).data,
            } for r in reviews[:6]],
        })


class MeView(generics.RetrieveUpdateAPIView):
    """GET/PATCH /api/me/  (own profile only)"""
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user
