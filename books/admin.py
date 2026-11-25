from django.contrib import admin
from .models import Book


@admin.register(Book)
class BookAdmin(admin.ModelAdmin):
    list_display = ("title", "author", "genre", "published_year", "source")
    list_filter = ("genre", "source")
    search_fields = ("title", "author", "genre", "isbn")
