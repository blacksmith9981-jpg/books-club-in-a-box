from django.db import IntegrityError
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions
from rest_framework.exceptions import ValidationError

from .models import ReadingListItem
from .serializers import ReadingListItemSerializer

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
