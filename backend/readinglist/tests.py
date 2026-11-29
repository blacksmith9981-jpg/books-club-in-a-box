from django.test import TestCase
from rest_framework.test import APIClient

from config.testutils import client_for, make_book, make_user
from .models import ReadingListItem


class ReadingListTests(TestCase):  # FR-11 + reading statuses
    def setUp(self):
        self.alice, self.bob = make_user("alice"), make_user("bob")
        self.book, self.other = make_book("One"), make_book("Two")
        self.a, self.b = client_for(self.alice), client_for(self.bob)

    def add(self, client, book, **data):
        return client.post("/api/reading-list/", {"book": book.id, **data}, format="json")

    def test_requires_login(self):
        self.assertEqual(APIClient().get("/api/reading-list/").status_code, 401)

    def test_add_view_remove(self):
        response = self.add(self.a, self.book)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["status"], "want_to_read")
        self.assertEqual(response.data["book_detail"]["title"], "One")
        self.assertEqual(len(self.a.get("/api/reading-list/").data), 1)
        self.assertEqual(self.a.delete(f"/api/reading-list/{self.book.id}/").status_code, 204)
        self.assertEqual(self.a.get("/api/reading-list/").data, [])

    def test_duplicate_add_rejected(self):
        self.add(self.a, self.book)
        self.assertEqual(self.add(self.a, self.book).status_code, 400)
        self.assertEqual(ReadingListItem.objects.count(), 1)

    def test_status_change_and_filter(self):
        self.add(self.a, self.book)
        self.add(self.a, self.other, status="reading")
        self.assertEqual(self.a.patch(f"/api/reading-list/{self.book.id}/", {"status": "finished"}, format="json").status_code, 200)
        self.assertEqual(len(self.a.get("/api/reading-list/?status=finished").data), 1)
        self.assertEqual(self.a.patch(f"/api/reading-list/{self.book.id}/", {"status": "bogus"}, format="json").status_code, 400)
        self.assertEqual(self.a.get("/api/reading-list/?status=bogus").status_code, 400)

    def test_cannot_switch_book_on_patch(self):  # previously caused a server error
        self.add(self.a, self.book)
        self.add(self.a, self.other)
        response = self.a.patch(f"/api/reading-list/{self.book.id}/", {"book": self.other.id}, format="json")
        self.assertEqual(response.status_code, 400)

    def test_users_cannot_touch_each_others_lists(self):
        self.add(self.a, self.book)
        self.assertEqual(self.b.get("/api/reading-list/").data, [])
        self.assertEqual(self.b.patch(f"/api/reading-list/{self.book.id}/", {"status": "reading"}, format="json").status_code, 404)
        self.assertEqual(self.b.delete(f"/api/reading-list/{self.book.id}/").status_code, 404)
        self.assertTrue(ReadingListItem.objects.filter(user=self.alice).exists())
