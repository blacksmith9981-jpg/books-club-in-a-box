from django.urls import path
from .views import BookReviewListCreateView, RecommendationListCreateView, ReviewDetailView

urlpatterns = [
    path("books/<int:pk>/reviews/", BookReviewListCreateView.as_view()),
    path("reviews/<int:pk>/", ReviewDetailView.as_view()),
    path("recommendations/", RecommendationListCreateView.as_view()),
]
