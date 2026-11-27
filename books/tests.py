import io
from unittest import mock

from django.core.management import call_command
from django.test import TestCase
from rest_framework.test import APIClient

from config.testutils import client_for, make_book, make_user
from . import google_books
from .models import Book

GOOGLE_VOLUME = {
    "id": "abc123",
    "volumeInfo": {
        "title": "Dune", "authors": ["Frank Herbert"], "categories": ["Fiction"],
        "description": "Desert planet.", "publishedDate": "1965-08-01",
        "imageLinks": {"thumbnail": "http://books.google.com/cover.jpg"},
        "industryIdentifiers": [{"type": "ISBN_13", "identifier": "9780441172719"}],
    },
}


class CatalogSeedTests(TestCase):
    def test_seed_loads_full_catalog_and_is_idempotent(self):
        call_command("seed_books", stdout=io.StringIO())
        count = Book.objects.count()
        self.assertGreaterEqual(count, 100)
        call_command("seed_books", stdout=io.StringIO())
        self.assertEqual(Book.objects.count(), count)
        self.assertGreaterEqual(Book.objects.values("genre").distinct().count(), 10)
        self.assertFalse(Book.objects.filter(cover_url="").exists())


class BrowseSearchTests(TestCase):  # FR-03, FR-04
    def setUp(self):
        self.client = APIClient()
        make_book("Pride and Prejudice", "Jane Austen", "Classics")
        make_book("1984", "George Orwell", "Science Fiction", published_year=1949)
        make_book("Animal Farm", "George Orwell", "Classics", published_year=1945)

    def test_list_is_paginated(self):
        data = self.client.get("/api/books/?page_size=2").data
        self.assertEqual(data["count"], 3)
        self.assertEqual(len(data["results"]), 2)
        self.assertIsNotNone(data["next"])

    def test_search_by_title_and_author(self):
        self.assertEqual(self.client.get("/api/books/?search=pride").data["count"], 1)
        self.assertEqual(self.client.get("/api/books/?search=ORWELL").data["count"], 2)

    def test_empty_search_result(self):
        self.assertEqual(self.client.get("/api/books/?search=zzzz").data["count"], 0)

    def test_genre_filter_and_genre_list(self):
        self.assertEqual(self.client.get("/api/books/?genre=classics").data["count"], 2)
        genres = self.client.get("/api/books/genres/").data
        self.assertIn({"genre": "Classics", "count": 2}, genres)

    def test_ordering(self):
        titles = [b["title"] for b in self.client.get("/api/books/?ordering=newest").data["results"]]
        self.assertEqual(titles[0], "1984")

    def test_detail_shows_required_fields_and_404(self):
        book = Book.objects.get(title="1984")
        data = self.client.get(f"/api/books/{book.id}/").data
        for field in ("title", "author", "genre", "description", "avg_rating", "review_count"):
            self.assertIn(field, data)
        self.assertEqual(self.client.get("/api/books/99999/").status_code, 404)


class GoogleBooksTests(TestCase):
    def setUp(self):
        self.user = make_user("alice")

    def test_normalize(self):
        data = google_books.normalize(GOOGLE_VOLUME)
        self.assertEqual(data["author"], "Frank Herbert")
        self.assertEqual(data["published_year"], 1965)
        self.assertEqual(data["isbn"], "9780441172719")
        self.assertTrue(data["cover_url"].startswith("https://"))

    def test_cover_drops_page_curl(self):
        volume = {"id": "x", "volumeInfo": {"imageLinks": {"thumbnail": "http://books.google.com/c?id=x&zoom=1&edge=curl&source=gbs_api"}}}
        self.assertEqual(google_books.normalize(volume)["cover_url"], "https://books.google.com/c?id=x&zoom=1&source=gbs_api")

    def test_description_html_and_long_genre_are_cleaned(self):
        volume = {"id": "x", "volumeInfo": {
            "description": "<p>Elizabeth is a <b>chemist</b> &amp; TV host.</p><p>Second   part.</p>",
            "categories": ["Fiction / Romance / General"]}}
        data = google_books.normalize(volume)
        self.assertEqual(data["description"], "Elizabeth is a chemist & TV host.\nSecond part.")
        self.assertEqual(data["genre"], "Fiction")

    @mock.patch("books.google_books._get", return_value={"items": [GOOGLE_VOLUME]})
    def test_external_search(self, _):
        response = APIClient().get("/api/books/external-search/?q=dune")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data[0]["google_volume_id"], "abc123")
        self.assertIsNone(response.data[0]["local_id"])

    def test_external_search_requires_query(self):
        self.assertEqual(APIClient().get("/api/books/external-search/?q=").status_code, 400)

    @mock.patch("books.google_books._get", side_effect=google_books.GoogleBooksError("down"))
    def test_google_outage_returns_503_not_crash(self, _):
        response = APIClient().get("/api/books/external-search/?q=dune")
        self.assertEqual(response.status_code, 503)
        self.assertIn("catalog", response.data["detail"])

    @mock.patch("books.google_books._get", return_value=GOOGLE_VOLUME)
    def test_import_saves_once(self, _):
        client = client_for(self.user)
        first = client.post("/api/books/import/", {"google_volume_id": "abc123"}, format="json")
        second = client.post("/api/books/import/", {"google_volume_id": "abc123"}, format="json")
        self.assertEqual(first.status_code, 201)
        self.assertEqual(second.status_code, 200)
        self.assertEqual(Book.objects.filter(google_volume_id="abc123").count(), 1)
        self.assertEqual(first.data["source"], "google")

    @mock.patch("books.google_books._get", return_value=GOOGLE_VOLUME)
    def test_import_links_existing_catalog_book_by_isbn(self, _):
        existing = make_book("Dune", "Frank Herbert", isbn="9780441172719")
        response = client_for(self.user).post("/api/books/import/", {"google_volume_id": "abc123"}, format="json")
        self.assertEqual(response.data["id"], existing.id)
        self.assertEqual(Book.objects.filter(title="Dune").count(), 1)

    @mock.patch("books.google_books._get", return_value=GOOGLE_VOLUME)
    def test_import_returns_same_title_and_author_instead_of_duplicate(self, _):
        existing = make_book("DUNE", "frank herbert", isbn="9999999999999")  # another edition
        response = client_for(self.user).post("/api/books/import/", {"google_volume_id": "abc123"}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["id"], existing.id)
        self.assertEqual(Book.objects.count(), 1)

    @mock.patch("books.google_books._get", return_value={"items": [GOOGLE_VOLUME]})
    def test_external_search_marks_books_already_in_catalog(self, _):
        existing = make_book("Dune", "Frank Herbert", isbn="9999999999999")
        response = APIClient().get("/api/books/external-search/?q=dune")
        self.assertEqual(response.data[0]["local_id"], existing.id)

    def test_import_requires_login_and_valid_id(self):
        self.assertEqual(APIClient().post("/api/books/import/", {"google_volume_id": "x"}, format="json").status_code, 401)
        bad = client_for(self.user).post("/api/books/import/", {"google_volume_id": "../etc"}, format="json")
        self.assertEqual(bad.status_code, 400)


class PreviewTests(TestCase):
    def setUp(self):
        from django.core.cache import cache
        cache.clear()
        self.book = make_book("Pride and Prejudice", "Jane Austen", isbn="9780141439518")

    def volume(self, vid, viewability, title="Pride and Prejudice"):
        return {"id": vid, "volumeInfo": {"title": title}, "accessInfo": {"viewability": viewability, "embeddable": True}}

    def test_prefers_full_view_and_caches(self):
        responses = [{"items": [self.volume("partial1", "PARTIAL")]}, {"items": [self.volume("full1", "ALL_PAGES")]}]
        with mock.patch("books.google_books._get", side_effect=responses) as get:
            first = APIClient().get(f"/api/books/{self.book.id}/preview/").data
            second = APIClient().get(f"/api/books/{self.book.id}/preview/").data
        self.assertEqual(first, {"available": True, "full_view": True, "volume_id": "full1"})
        self.assertEqual(second, first)
        self.assertEqual(get.call_count, 2)  # second request came from the cache

    def test_no_preview_and_unrelated_titles_ignored(self):
        responses = [{"items": [self.volume("x", "NO_PAGES")]}, {"items": [self.volume("y", "ALL_PAGES", "Other Book")]}, {}]
        with mock.patch("books.google_books._get", side_effect=responses):
            data = APIClient().get(f"/api/books/{self.book.id}/preview/").data
        self.assertEqual(data, {"available": False, "full_view": False, "volume_id": ""})

    @mock.patch("books.google_books._get", side_effect=google_books.GoogleBooksError("down"))
    def test_google_down_is_503(self, _):
        self.assertEqual(APIClient().get(f"/api/books/{self.book.id}/preview/").status_code, 503)
        self.assertEqual(APIClient().get("/api/books/99999/preview/").status_code, 404)
