from django.urls import path
from .views import ClubDetailView, ClubListCreateView, ClubMembersView, JoinClubView, LeaveClubView

urlpatterns = [
    path("clubs/", ClubListCreateView.as_view()),
    path("clubs/<int:pk>/", ClubDetailView.as_view()),
    path("clubs/<int:pk>/join/", JoinClubView.as_view()),
    path("clubs/<int:pk>/leave/", LeaveClubView.as_view()),
    path("clubs/<int:pk>/members/", ClubMembersView.as_view()),
]
