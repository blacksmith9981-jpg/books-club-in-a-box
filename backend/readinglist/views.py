from django.db import IntegrityError
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.exceptions import ValidationError

from books.views import free_book_or_404
from .models import ReadingListItem, ReadingProgress
from .serializers import ReadingListItemSerializer, ReadingProgressSerializer

VALID_STATUSES = {choice for choice, _ in ReadingListItem.STATUS_CHOICES}


class ReadingListView(generics.ListCreateAPIView):
    """GET /api/reading-list/?status=reading   |   POST /api/reading-list/ {book, status?}"""
    serializer_class = ReadingListItemSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = ReadingListItem.objects.filter(user=self.request.user).select_related("book")
        status = self.request.query_params.get("status")
        if status:
            if status not in VALID_STATUSES:
                raise ValidationError({"status": f"Use one of: {', '.join(sorted(VALID_STATUSES))}."})
            qs = qs.filter(status=status)
        return qs

    def perform_create(self, serializer):
        try:
            serializer.save(user=self.request.user)
        except IntegrityError:
            raise ValidationError({"book": ["This book is already on your reading list."]})


class ReadingListItemView(generics.RetrieveUpdateDestroyAPIView):
    """GET/PATCH/DELETE /api/reading-list/<book_id>/   (uses the BOOK id; own items only)"""
    serializer_class = ReadingListItemSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return get_object_or_404(
            ReadingListItem.objects.select_related("book"),
            user=self.request.user, book_id=self.kwargs["book_id"],
        )


class ReadingProgressListView(generics.ListAPIView):
    """GET /api/reading-progress/ -> free books you have started, most recent first (Continue reading)."""
    serializer_class = ReadingProgressSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return ReadingProgress.objects.filter(user=self.request.user).select_related("book")[:12]


class ReadingProgressView(APIView):
    """GET / PUT /api/reading-progress/<book_id>/ {chapter, position}: remember where you stopped."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, book_id):
        item = get_object_or_404(ReadingProgress.objects.select_related("book"), user=request.user, book_id=book_id)
        return Response(ReadingProgressSerializer(item).data)

    def put(self, request, book_id):
        book = free_book_or_404(book_id)
        item = ReadingProgress.objects.filter(user=request.user, book=book).first()
        serializer = ReadingProgressSerializer(item, data=request.data, context={"book": book})
        serializer.is_valid(raise_exception=True)
        try:
            saved = serializer.save(user=request.user, book=book)
        except IntegrityError:  # two tabs saved at the same moment
            saved = ReadingProgress.objects.get(user=request.user, book=book)
            saved.chapter = serializer.validated_data["chapter"]
            saved.position = serializer.validated_data["position"]
            saved.save()
        return Response(ReadingProgressSerializer(saved).data)
