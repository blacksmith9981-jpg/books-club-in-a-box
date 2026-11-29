from django.urls import path
from .views import BookDetailView, ChapterDetailView, ChapterListView, BookListView, ExternalSearchView, GenreListView, ImportBookView

urlpatterns = [
    path("books/", BookListView.as_view()),
    path("books/genres/", GenreListView.as_view()),
    path("books/external-search/", ExternalSearchView.as_view()),
    path("books/import/", ImportBookView.as_view()),
    path("books/<int:pk>/", BookDetailView.as_view()),
    path("books/<int:pk>/chapters/", ChapterListView.as_view()),
    path("books/<int:pk>/chapters/<int:number>/", ChapterDetailView.as_view()),
]
