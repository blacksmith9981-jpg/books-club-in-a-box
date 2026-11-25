"""Shared helpers for the test suites."""
from django.contrib.auth.models import User
from rest_framework.test import APIClient

from books.models import Book

PASSWORD = "Str0ng-reader-pass"


def make_user(username, email=None):
    return User.objects.create_user(username=username, email=email or f"{username}@example.com", password=PASSWORD)


def client_for(user=None):
    client = APIClient()
    if user is not None:
        client.force_authenticate(user)
    return client


def make_book(title="Test Book", author="Test Author", genre="Classics", **extra):
    return Book.objects.create(title=title, author=author, genre=genre, **extra)
