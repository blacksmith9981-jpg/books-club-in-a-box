from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions

from .models import ReadingListItem
from .serializers import ReadingListItemSerializer


class ReadingListView(generics.ListCreateAPIView):
    """GET /api/reading-list/?status=reading   |   POST /api/reading-list/ {book, status?}"""
    serializer_class = ReadingListItemSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = ReadingListItem.objects.filter(user=self.request.user).select_related("book")
        status = self.request.query_params.get("status")
        return qs.filter(status=status) if status else qs

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class ReadingListItemView(generics.RetrieveUpdateDestroyAPIView):
    """PATCH/DELETE /api/reading-list/<book_id>/   (book ki id use hoti hai)"""
    serializer_class = ReadingListItemSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return get_object_or_404(ReadingListItem, user=self.request.user, book_id=self.kwargs["book_id"])
