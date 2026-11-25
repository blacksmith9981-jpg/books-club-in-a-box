"""
Visibility rule (owner decision D4): anyone can READ club discussions and comments;
only club members can create them; only the author can edit or delete their own.
"""
from django.db.models import Count
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions
from rest_framework.exceptions import PermissionDenied

from clubs.models import BookClub, Membership
from config.pagination import StandardPagination
from .models import Comment, Discussion
from .serializers import CommentSerializer, DiscussionSerializer


class IsAuthorOrReadOnly(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        return request.method in permissions.SAFE_METHODS or obj.author == request.user


def require_membership(user, club):
    if not Membership.objects.filter(user=user, club=club).exists():
        raise PermissionDenied("Join this club to post or comment.")


class ClubDiscussionListCreateView(generics.ListCreateAPIView):
    """GET/POST /api/clubs/<id>/discussions/"""
    serializer_class = DiscussionSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]
    pagination_class = StandardPagination

    def get_queryset(self):
        club = get_object_or_404(BookClub, pk=self.kwargs["pk"])
        return (Discussion.objects.filter(club=club).select_related("author")
                .annotate(comment_count=Count("comments")).order_by("-created_at", "-id"))

    def perform_create(self, serializer):
        club = get_object_or_404(BookClub, pk=self.kwargs["pk"])
        require_membership(self.request.user, club)
        discussion = serializer.save(club=club, author=self.request.user)
        discussion.comment_count = 0


class DiscussionDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = DiscussionSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsAuthorOrReadOnly]

    def get_queryset(self):
        return Discussion.objects.select_related("author").annotate(comment_count=Count("comments"))


class CommentListCreateView(generics.ListCreateAPIView):
    """GET/POST /api/discussions/<id>/comments/"""
    serializer_class = CommentSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        discussion = get_object_or_404(Discussion, pk=self.kwargs["pk"])
        return Comment.objects.filter(discussion=discussion).select_related("author")

    def perform_create(self, serializer):
        discussion = get_object_or_404(Discussion, pk=self.kwargs["pk"])
        require_membership(self.request.user, discussion.club)
        serializer.save(discussion=discussion, author=self.request.user)


class CommentDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = CommentSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsAuthorOrReadOnly]
    queryset = Comment.objects.select_related("author")
