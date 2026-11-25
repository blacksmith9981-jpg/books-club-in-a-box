from django.urls import path
from .views import (
    ClubDiscussionListCreateView, CommentDetailView,
    CommentListCreateView, DiscussionDetailView,
)

urlpatterns = [
    path("clubs/<int:pk>/discussions/", ClubDiscussionListCreateView.as_view()),
    path("discussions/<int:pk>/", DiscussionDetailView.as_view()),
    path("discussions/<int:pk>/comments/", CommentListCreateView.as_view()),
    path("comments/<int:pk>/", CommentDetailView.as_view()),
]
