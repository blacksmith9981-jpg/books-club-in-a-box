from django.db import IntegrityError, transaction
from django.db.models import Count, Exists, OuterRef, Q, Value
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from config.pagination import StandardPagination
from .models import BookClub, Membership
from .serializers import ClubSerializer, MemberSerializer


class IsCreatorOrReadOnly(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        return request.method in permissions.SAFE_METHODS or obj.creator == request.user


def clubs_for(user):
    qs = BookClub.objects.select_related("creator", "current_book").annotate(
        member_count=Count("memberships", distinct=True)
    ).order_by("-created_at", "-id")
    if user.is_authenticated:
        return qs.annotate(is_member=Exists(Membership.objects.filter(club=OuterRef("pk"), user=user)))
    return qs.annotate(is_member=Value(False))


class ClubListCreateView(generics.ListCreateAPIView):
    """GET /api/clubs/?search=...&mine=true&page=1   |   POST /api/clubs/"""
    serializer_class = ClubSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]
    pagination_class = StandardPagination

    def get_queryset(self):
        qs = clubs_for(self.request.user)
        search = self.request.query_params.get("search", "").strip()
        if search:
            qs = qs.filter(Q(name__icontains=search) | Q(description__icontains=search)
                           | Q(current_book__title__icontains=search) | Q(current_book__genre__icontains=search))
        if self.request.query_params.get("mine") == "true" and self.request.user.is_authenticated:
            qs = qs.filter(memberships__user=self.request.user)
        return qs

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        # Club + creator membership are saved together, or not at all.
        with transaction.atomic():
            club = serializer.save(creator=request.user)
            Membership.objects.create(user=request.user, club=club, role="admin")
        club = clubs_for(request.user).get(pk=club.pk)
        return Response(self.get_serializer(club).data, status=status.HTTP_201_CREATED)


class ClubDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ClubSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsCreatorOrReadOnly]

    def get_queryset(self):
        return clubs_for(self.request.user)

    def update(self, request, *args, **kwargs):
        super().update(request, *args, **kwargs)
        club = clubs_for(request.user).get(pk=kwargs["pk"])
        return Response(self.get_serializer(club).data)


class JoinClubView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        club = get_object_or_404(BookClub, pk=pk)
        try:
            _, created = Membership.objects.get_or_create(user=request.user, club=club)
        except IntegrityError:  # two join requests at the same moment
            created = False
        if not created:
            return Response({"detail": "You are already a member of this club."}, status=status.HTTP_400_BAD_REQUEST)
        return Response({"detail": "You joined the club."}, status=status.HTTP_201_CREATED)


class LeaveClubView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        club = get_object_or_404(BookClub, pk=pk)
        if club.creator == request.user:
            return Response({"detail": "The club creator cannot leave the club."}, status=status.HTTP_400_BAD_REQUEST)
        deleted, _ = Membership.objects.filter(user=request.user, club=club).delete()
        if not deleted:
            return Response({"detail": "You are not a member of this club."}, status=status.HTTP_400_BAD_REQUEST)
        return Response({"detail": "You left the club. Your posts are kept."})


class ClubMembersView(generics.ListAPIView):
    serializer_class = MemberSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        get_object_or_404(BookClub, pk=self.kwargs["pk"])
        return Membership.objects.filter(club_id=self.kwargs["pk"]).select_related("user").order_by("joined_at")
