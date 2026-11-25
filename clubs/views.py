from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import BookClub, Membership
from .serializers import ClubSerializer, MemberSerializer


class IsCreatorOrReadOnly(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        return request.method in permissions.SAFE_METHODS or obj.creator == request.user


class ClubListCreateView(generics.ListCreateAPIView):
    """GET /api/clubs/?search=...&mine=true   |   POST /api/clubs/"""
    serializer_class = ClubSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        qs = BookClub.objects.annotate(member_count=Count("memberships"))
        search = self.request.query_params.get("search")
        if search:
            qs = qs.filter(Q(name__icontains=search) | Q(description__icontains=search))
        if self.request.query_params.get("mine") == "true" and self.request.user.is_authenticated:
            qs = qs.filter(id__in=Membership.objects.filter(user=self.request.user).values("club_id"))
        return qs

    def perform_create(self, serializer):
        club = serializer.save(creator=self.request.user)
        # Creator automatically club ka admin member ban jata hai
        Membership.objects.create(user=self.request.user, club=club, role="admin")


class ClubDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ClubSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsCreatorOrReadOnly]

    def get_queryset(self):
        return BookClub.objects.annotate(member_count=Count("memberships"))


class JoinClubView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        club = get_object_or_404(BookClub, pk=pk)
        _, created = Membership.objects.get_or_create(user=request.user, club=club)
        if not created:
            return Response({"detail": "Aap pehle se is club ke member hain."}, status=status.HTTP_400_BAD_REQUEST)
        return Response({"detail": "Club join ho gaya."}, status=status.HTTP_201_CREATED)


class LeaveClubView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        club = get_object_or_404(BookClub, pk=pk)
        if club.creator == request.user:
            return Response({"detail": "Club creator club chhod nahi sakta."}, status=status.HTTP_400_BAD_REQUEST)
        deleted, _ = Membership.objects.filter(user=request.user, club=club).delete()
        if not deleted:
            return Response({"detail": "Aap is club ke member nahi hain."}, status=status.HTTP_400_BAD_REQUEST)
        return Response({"detail": "Club chhod diya."})


class ClubMembersView(generics.ListAPIView):
    serializer_class = MemberSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        return Membership.objects.filter(club_id=self.kwargs["pk"]).select_related("user")
