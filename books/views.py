from django.db import IntegrityError
from django.db.models import Avg, Count, Q
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from config.pagination import StandardPagination
from . import google_books
from .models import Book
from .serializers import BookSerializer, ExternalBookSerializer, ImportBookSerializer

ORDERING = {
    "title": "title",
    "author": "author",
    "newest": "-published_year",
    "oldest": "published_year",
    "rating": "-avg_rating",
}
UNAVAILABLE = (
    "Google Books is unavailable right now. You can still browse and search our catalog. "
    "(Administrators: set a free GOOGLE_BOOKS_API_KEY to enable this.)"
)


def books_with_stats():
    return Book.objects.annotate(
        avg_rating=Avg("reviews__rating"),
        review_count=Count("reviews", distinct=True),
    )


class BookListView(generics.ListAPIView):
    """GET /api/books/?search=orwell&genre=Fantasy&ordering=rating&page=1&page_size=24"""
    serializer_class = BookSerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = StandardPagination

    def get_queryset(self):
        qs = books_with_stats()
        search = self.request.query_params.get("search", "").strip()
        genre = self.request.query_params.get("genre", "").strip()
        if search:
            qs = qs.filter(Q(title__icontains=search) | Q(author__icontains=search) | Q(genre__icontains=search))
        if genre:
            qs = qs.filter(genre__iexact=genre)
        ordering = ORDERING.get(self.request.query_params.get("ordering", ""), "title")
        return qs.order_by(ordering, "id") if ordering != "-avg_rating" else qs.order_by("-avg_rating", "title", "id")


class BookDetailView(generics.RetrieveAPIView):
    serializer_class = BookSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        return books_with_stats()


class GenreListView(APIView):
    """GET /api/books/genres/ -> [{"genre": "Fantasy", "count": 11}, ...]"""
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        rows = (Book.objects.exclude(genre="").values("genre")
                .annotate(count=Count("id")).order_by("genre"))
        return Response(list(rows))


class ExternalSearchView(APIView):
    """GET /api/books/external-search/?q=dune  (Google Books; results are not saved)"""
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        query = request.query_params.get("q", "").strip()
        if not query:
            return Response({"detail": "Enter a title or author to search."}, status=status.HTTP_400_BAD_REQUEST)
        if len(query) > 200:
            return Response({"detail": "Search text is too long."}, status=status.HTTP_400_BAD_REQUEST)
        try:
            results = google_books.search(query)
        except google_books.GoogleBooksError:
            return Response({"detail": UNAVAILABLE}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        local = dict(Book.objects.filter(
            google_volume_id__in=[item["google_volume_id"] for item in results]
        ).values_list("google_volume_id", "id"))
        for item in results:
            item["local_id"] = local.get(item["google_volume_id"])
        return Response(ExternalBookSerializer(results, many=True).data)


class ImportBookView(APIView):
    """POST /api/books/import/ {"google_volume_id": "..."} -> saves the book locally (no duplicates)."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = ImportBookSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        volume_id = serializer.validated_data["google_volume_id"]

        existing = Book.objects.filter(google_volume_id=volume_id).first()
        if existing:
            return Response(BookSerializer(books_with_stats().get(pk=existing.pk)).data)
        try:
            data = google_books.get_volume(volume_id)
        except ValueError:
            return Response({"google_volume_id": ["Invalid Google volume id."]}, status=status.HTTP_400_BAD_REQUEST)
        except google_books.GoogleBooksError:
            return Response({"detail": UNAVAILABLE}, status=status.HTTP_503_SERVICE_UNAVAILABLE)

        # Same edition already in the catalog (matched by ISBN)? Link it instead of duplicating.
        match = Book.objects.filter(isbn=data["isbn"], google_volume_id__isnull=True).first() if data["isbn"] else None
        if match:
            match.google_volume_id = volume_id
            match.save(update_fields=["google_volume_id"])
            return Response(BookSerializer(books_with_stats().get(pk=match.pk)).data)
        try:
            book = Book.objects.create(source="google", **data)
        except IntegrityError:  # two users imported the same book at the same moment
            book = Book.objects.get(google_volume_id=volume_id)
            return Response(BookSerializer(books_with_stats().get(pk=book.pk)).data)
        return Response(BookSerializer(books_with_stats().get(pk=book.pk)).data, status=status.HTTP_201_CREATED)
