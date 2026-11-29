from django.urls import path
from .views import (
    ClubDiscussionListCreateView, CommentDetailView, CommentLikeView,
    CommentListCreateView, DiscussionDetailView, DiscussionLikeView,
)

urlpatterns = [
    path("clubs/<int:pk>/discussions/", ClubDiscussionListCreateView.as_view()),
    path("discussions/<int:pk>/", DiscussionDetailView.as_view()),
    path("discussions/<int:pk>/like/", DiscussionLikeView.as_view()),
    path("discussions/<int:pk>/comments/", CommentListCreateView.as_view()),
    path("comments/<int:pk>/", CommentDetailView.as_view()),
    path("comments/<int:pk>/like/", CommentLikeView.as_view()),
]
