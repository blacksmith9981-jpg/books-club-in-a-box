from django.db import IntegrityError
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions
from rest_framework.exceptions import NotFound, ValidationError

from books.models import Book
from clubs.models import Membership
from .models import Recommendation, Review
from .serializers import RecommendationSerializer, ReviewSerializer

DUPLICATE_REVIEW = "You have already reviewed this book. Edit your existing review instead."


class IsOwnerOrReadOnly(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        return request.method in permissions.SAFE_METHODS or obj.user == request.user


class BookReviewListCreateView(generics.ListCreateAPIView):
    """GET/POST /api/books/<id>/reviews/"""
    serializer_class = ReviewSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        book = get_object_or_404(Book, pk=self.kwargs["pk"])
        return Review.objects.filter(book=book).select_related("user")

    def perform_create(self, serializer):
        book = get_object_or_404(Book, pk=self.kwargs["pk"])
        if Review.objects.filter(book=book, user=self.request.user).exists():
            raise ValidationError({"detail": DUPLICATE_REVIEW})
        try:
            serializer.save(book=book, user=self.request.user)
        except IntegrityError:  # two submissions at the same moment
            raise ValidationError({"detail": DUPLICATE_REVIEW})


class ReviewDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ReviewSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsOwnerOrReadOnly]
    queryset = Review.objects.select_related("user")


class RecommendationListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/recommendations/?box=received|sent|club&club=<id>
    POST /api/recommendations/  {book, to_username?, club?, message?}
    """
    serializer_class = RecommendationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        qs = Recommendation.objects.select_related("book", "from_user", "to_user", "club")
        box = self.request.query_params.get("box", "received")
        if box == "sent":
            return qs.filter(from_user=user)
        if box == "club":
            club_id = self.request.query_params.get("club", "")
            if not club_id.isdigit():
                raise ValidationError({"club": "Add ?club=<id> to see a club's recommendations."})
            if not Membership.objects.filter(user=user, club_id=club_id).exists():
                raise NotFound("Club not found among your clubs.")
            return qs.filter(club_id=club_id)
        if box != "received":
            raise ValidationError({"box": "Use received, sent, or club."})
        return qs.filter(to_user=user)

    def perform_create(self, serializer):
        serializer.save(from_user=self.request.user)
