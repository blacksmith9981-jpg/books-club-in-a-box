from django.db.models import Count
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions
from rest_framework.exceptions import PermissionDenied

from clubs.models import BookClub, Membership
from .models import Comment, Discussion
from .serializers import CommentSerializer, DiscussionSerializer


class IsAuthorOrReadOnly(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        return request.method in permissions.SAFE_METHODS or obj.author == request.user


def require_membership(user, club):
    if not Membership.objects.filter(user=user, club=club).exists():
        raise PermissionDenied("Pehle club join karein.")


class ClubDiscussionListCreateView(generics.ListCreateAPIView):
    """GET/POST /api/clubs/<id>/discussions/"""
    serializer_class = DiscussionSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        return Discussion.objects.filter(club_id=self.kwargs["pk"]).annotate(comment_count=Count("comments"))

    def perform_create(self, serializer):
        club = get_object_or_404(BookClub, pk=self.kwargs["pk"])
        require_membership(self.request.user, club)
        serializer.save(club=club, author=self.request.user)


class DiscussionDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = DiscussionSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsAuthorOrReadOnly]

    def get_queryset(self):
        return Discussion.objects.annotate(comment_count=Count("comments"))


class CommentListCreateView(generics.ListCreateAPIView):
    """GET/POST /api/discussions/<id>/comments/"""
    serializer_class = CommentSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        return Comment.objects.filter(discussion_id=self.kwargs["pk"])

    def perform_create(self, serializer):
        discussion = get_object_or_404(Discussion, pk=self.kwargs["pk"])
        require_membership(self.request.user, discussion.club)
        serializer.save(discussion=discussion, author=self.request.user)


class CommentDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = CommentSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsAuthorOrReadOnly]
    queryset = Comment.objects.all()
