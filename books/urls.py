from django.urls import path
from .views import BookDetailView, BookListView

urlpatterns = [
    path("books/", BookListView.as_view()),
    path("books/<int:pk>/", BookDetailView.as_view()),
]
