from django.urls import path
from .views import ReadingListItemView, ReadingListView, ReadingProgressListView, ReadingProgressView

urlpatterns = [
    path("reading-list/", ReadingListView.as_view()),
    path("reading-list/<int:book_id>/", ReadingListItemView.as_view()),
    path("reading-progress/", ReadingProgressListView.as_view()),
    path("reading-progress/<int:book_id>/", ReadingProgressView.as_view()),
]
