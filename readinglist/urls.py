from django.urls import path
from .views import ReadingListItemView, ReadingListView

urlpatterns = [
    path("reading-list/", ReadingListView.as_view()),
    path("reading-list/<int:book_id>/", ReadingListItemView.as_view()),
]
