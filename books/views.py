from django.db.models import Avg, Count, Q
from rest_framework import generics, permissions

from .models import Book
from .serializers import BookSerializer


def books_with_stats():
    return Book.objects.annotate(
        avg_rating=Avg("reviews__rating"),
        review_count=Count("reviews"),
    )


class BookListView(generics.ListAPIView):
    """GET /api/books/?search=harry&genre=Fantasy"""
    serializer_class = BookSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        qs = books_with_stats()
        search = self.request.query_params.get("search")
        genre = self.request.query_params.get("genre")
        if search:
            qs = qs.filter(
                Q(title__icontains=search) | Q(author__icontains=search) | Q(genre__icontains=search)
            )
        if genre:
            qs = qs.filter(genre__iexact=genre)
        return qs


class BookDetailView(generics.RetrieveAPIView):
    serializer_class = BookSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        return books_with_stats()
