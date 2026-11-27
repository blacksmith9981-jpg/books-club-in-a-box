"""
Visibility rule (owner decision D4): anyone can READ club discussions and comments;
only club members can create (and like) them; only the author can edit or delete their own.
"""
from django.db import IntegrityError
from django.db.models import BooleanField, Count, Exists, IntegerField, Max, OuterRef, Subquery, Value
from django.db.models.functions import Coalesce
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from clubs.models import BookClub, Membership
from config.pagination import StandardPagination
from .models import Comment, CommentLike, Discussion, DiscussionLike
from .serializers import CommentSerializer, DiscussionSerializer


class IsAuthorOrReadOnly(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        return request.method in permissions.SAFE_METHODS or obj.author == request.user


def require_membership(user, club):
    if not Membership.objects.filter(user=user, club=club).exists():
        raise PermissionDenied("Join this club to post or comment.")


def _count(model, field):
    """Subquery counting `model` rows that point at the outer row through `field`."""
    rows = model.objects.filter(**{field: OuterRef("pk")}).values(field).annotate(n=Count("id")).values("n")
    return Coalesce(Subquery(rows, output_field=IntegerField()), Value(0))


def _liked(like_model, field, user):
    if not user.is_authenticated:
        return Value(False, output_field=BooleanField())
    return Exists(like_model.objects.filter(**{field: OuterRef("pk"), "user": user}))


def discussions_for(user):
    """Discussions with reply and like counts, last activity, and whether `user` liked each one."""
    last_reply = (Comment.objects.filter(discussion=OuterRef("pk")).values("discussion")
                  .annotate(t=Max("created_at")).values("t"))
    return Discussion.objects.select_related("author").annotate(
        comment_count=_count(Comment, "discussion"),
        like_count=_count(DiscussionLike, "discussion"),
        last_activity=Coalesce(Subquery(last_reply), "created_at"),
        liked=_liked(DiscussionLike, "discussion", user),
    )


def comments_for(user):
    return Comment.objects.select_related("author").annotate(
        like_count=_count(CommentLike, "comment"),
        liked=_liked(CommentLike, "comment", user),
    )


class ClubDiscussionListCreateView(generics.ListCreateAPIView):
    """GET/POST /api/clubs/<id>/discussions/"""
    serializer_class = DiscussionSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]
    pagination_class = StandardPagination

    def get_queryset(self):
        club = get_object_or_404(BookClub, pk=self.kwargs["pk"])
        return discussions_for(self.request.user).filter(club=club).order_by("-created_at", "-id")

    def perform_create(self, serializer):
        club = get_object_or_404(BookClub, pk=self.kwargs["pk"])
        require_membership(self.request.user, club)
        discussion = serializer.save(club=club, author=self.request.user)
        discussion.comment_count = 0
        discussion.like_count = 0
        discussion.liked = False
        discussion.last_activity = discussion.created_at


class DiscussionDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = DiscussionSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsAuthorOrReadOnly]

    def get_queryset(self):
        return discussions_for(self.request.user)


class CommentListCreateView(generics.ListCreateAPIView):
    """GET/POST /api/discussions/<id>/comments/"""
    serializer_class = CommentSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        discussion = get_object_or_404(Discussion, pk=self.kwargs["pk"])
        return comments_for(self.request.user).filter(discussion=discussion).order_by("created_at", "id")

    def perform_create(self, serializer):
        discussion = get_object_or_404(Discussion, pk=self.kwargs["pk"])
        require_membership(self.request.user, discussion.club)
        comment = serializer.save(discussion=discussion, author=self.request.user)
        comment.like_count = 0
        comment.liked = False


class CommentDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = CommentSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsAuthorOrReadOnly]

    def get_queryset(self):
        return comments_for(self.request.user)


class _LikeView(APIView):
    """POST = like, DELETE = unlike. Club members only. Returns {"liked", "like_count"}."""
    permission_classes = [permissions.IsAuthenticated]
    model = like_model = None
    field = ""

    def club_of(self, obj):
        raise NotImplementedError

    def respond(self, obj, liked):
        return Response({"liked": liked, "like_count": self.like_model.objects.filter(**{self.field: obj}).count()})

    def post(self, request, pk):
        obj = get_object_or_404(self.model, pk=pk)
        require_membership(request.user, self.club_of(obj))
        try:
            self.like_model.objects.get_or_create(**{self.field: obj, "user": request.user})
        except IntegrityError:  # double click: the like already exists
            pass
        return self.respond(obj, True)

    def delete(self, request, pk):
        obj = get_object_or_404(self.model, pk=pk)
        self.like_model.objects.filter(**{self.field: obj, "user": request.user}).delete()
        return self.respond(obj, False)


class DiscussionLikeView(_LikeView):
    """POST/DELETE /api/discussions/<id>/like/"""
    model, like_model, field = Discussion, DiscussionLike, "discussion"

    def club_of(self, obj):
        return obj.club


class CommentLikeView(_LikeView):
    """POST/DELETE /api/comments/<id>/like/"""
    model, like_model, field = Comment, CommentLike, "comment"

    def club_of(self, obj):
        return obj.discussion.club
