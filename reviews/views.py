from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions
from rest_framework.exceptions import ValidationError

from books.models import Book
from .models import Recommendation, Review
from .serializers import RecommendationSerializer, ReviewSerializer


class IsOwnerOrReadOnly(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        return request.method in permissions.SAFE_METHODS or obj.user == request.user


class BookReviewListCreateView(generics.ListCreateAPIView):
    """GET/POST /api/books/<id>/reviews/"""
    serializer_class = ReviewSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        return Review.objects.filter(book_id=self.kwargs["pk"]).select_related("user")

    def perform_create(self, serializer):
        book = get_object_or_404(Book, pk=self.kwargs["pk"])
        if Review.objects.filter(book=book, user=self.request.user).exists():
            raise ValidationError({"detail": "Aap is book ka review pehle de chuke hain. PATCH se update karein."})
        serializer.save(book=book, user=self.request.user)


class ReviewDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ReviewSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsOwnerOrReadOnly]
    queryset = Review.objects.all()


class RecommendationListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/recommendations/?box=received|sent|club&club=<id>
    POST /api/recommendations/  {book, to_username?, club?, message}
    """
    serializer_class = RecommendationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        box = self.request.query_params.get("box", "received")
        if box == "sent":
            return Recommendation.objects.filter(from_user=user)
        if box == "club":
            return Recommendation.objects.filter(club_id=self.request.query_params.get("club"),
                                                 club__memberships__user=user)
        return Recommendation.objects.filter(Q(to_user=user))

    def perform_create(self, serializer):
        serializer.save(from_user=self.request.user)
