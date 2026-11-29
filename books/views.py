from django.db import IntegrityError
from django.db.models import Avg, Count, Q
from rest_framework import generics, permissions, status
from rest_framework.exceptions import NotFound
from rest_framework.response import Response
from rest_framework.views import APIView

from config.pagination import StandardPagination
from . import google_books
from .models import Book, Chapter
from .serializers import BookSerializer, BookSummarySerializer, ExternalBookSerializer, ImportBookSerializer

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


def _same_book(book, item):
    """True when a local book row and a Google result describe the same book."""
    return (book["google_volume_id"] == item["google_volume_id"]
            or (item["isbn"] and book["isbn"] == item["isbn"])
            or (book["title"].casefold() == item["title"].casefold()
                and book["author"].casefold() == item["author"].casefold()))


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
        if self.request.query_params.get("free") in ("true", "1"):
            qs = qs.exclude(free_source_url="")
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
        for item in results:
            item["local_id"] = None
        if results:
            # Mark results we already have: same Google volume, same ISBN, or same title + author.
            match = Q(google_volume_id__in=[item["google_volume_id"] for item in results])
            match |= Q(isbn__in=[item["isbn"] for item in results if item["isbn"]])
            for item in results:
                match |= Q(title__iexact=item["title"], author__iexact=item["author"])
            local = list(Book.objects.filter(match).values("id", "google_volume_id", "isbn", "title", "author"))
            for item in results:
                item["local_id"] = next((book["id"] for book in local if _same_book(book, item)), None)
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

        # Already in the catalog (same ISBN, or same title + author in another edition)?
        # Return that book instead of creating a duplicate.
        match = Book.objects.filter(isbn=data["isbn"]).first() if data["isbn"] else None
        match = match or Book.objects.filter(title__iexact=data["title"], author__iexact=data["author"]).order_by("id").first()
        if match:
            if not match.google_volume_id:
                match.google_volume_id = volume_id
                match.save(update_fields=["google_volume_id"])
            return Response(BookSerializer(books_with_stats().get(pk=match.pk)).data)
        try:
            book = Book.objects.create(source="google", **data)
        except IntegrityError:  # two users imported the same book at the same moment
            book = Book.objects.get(google_volume_id=volume_id)
            return Response(BookSerializer(books_with_stats().get(pk=book.pk)).data)
        return Response(BookSerializer(books_with_stats().get(pk=book.pk)).data, status=status.HTTP_201_CREATED)



def free_book_or_404(pk):
    book = generics.get_object_or_404(Book, pk=pk)
    if not book.free_to_read:
        raise NotFound("This book is not in the free library.")
    return book


class ChapterListView(APIView):
    """GET /api/books/<id>/chapters/ -> table of contents of a free book (+ your saved place)."""
    permission_classes = [permissions.AllowAny]

    def get(self, request, pk):
        book = free_book_or_404(pk)
        progress = None
        if request.user.is_authenticated:
            saved = book.reading_progress.filter(user=request.user).first()
            if saved:
                progress = {"chapter": saved.chapter, "position": saved.position, "updated_at": saved.updated_at}
        return Response({
            "book": BookSummarySerializer(book).data,
            "source_url": book.free_source_url,
            "license": "Public domain. Text from Standard Ebooks (CC0 1.0).",
            "reading_minutes": round(book.free_words / 250),
            "chapters": list(book.chapters.values("number", "title", "words")),
            "progress": progress,
        })


class ChapterDetailView(APIView):
    """GET /api/books/<id>/chapters/<number>/ -> one chapter's cleaned HTML."""
    permission_classes = [permissions.AllowAny]

    def get(self, request, pk, number):
        book = free_book_or_404(pk)
        chapter = generics.get_object_or_404(Chapter, book=book, number=number)
        total = book.chapters.count()
        return Response({
            "number": chapter.number, "title": chapter.title, "content": chapter.content, "words": chapter.words,
            "total": total,
            "previous": chapter.number - 1 if chapter.number > 1 else None,
            "next": chapter.number + 1 if chapter.number < total else None,
        })
