from django.test import TestCase
from rest_framework.test import APIClient

from config.testutils import client_for, make_book, make_user
from .models import BookClub, Membership


class ClubTests(TestCase):  # FR-05, FR-06
    def setUp(self):
        self.alice = make_user("alice")
        self.bob = make_user("bob")
        self.book = make_book()
        self.a = client_for(self.alice)
        self.b = client_for(self.bob)

    def create_club(self, client=None, **data):
        body = {"name": "Classics Circle", "description": "Old books, fresh eyes.", "current_book": self.book.id, **data}
        return (client or self.a).post("/api/clubs/", body, format="json")

    def test_anonymous_cannot_create(self):
        self.assertEqual(self.create_club(APIClient()).status_code, 401)

    def test_create_requires_name_and_description(self):
        response = self.create_club(name="  ", description="")
        self.assertEqual(response.status_code, 400)
        self.assertIn("name", response.data)
        self.assertIn("description", response.data)

    def test_creator_becomes_admin_member_and_club_is_listed(self):
        response = self.create_club()
        self.assertEqual(response.status_code, 201)
        self.assertTrue(response.data["is_member"])
        self.assertEqual(response.data["member_count"], 1)
        self.assertEqual(response.data["current_book_detail"]["title"], self.book.title)
        self.assertTrue(Membership.objects.filter(user=self.alice, role="admin").exists())
        listed = APIClient().get("/api/clubs/").data
        self.assertEqual(listed["count"], 1)
        self.assertFalse(listed["results"][0]["is_member"])

    def test_duplicate_name_rejected_case_insensitive(self):
        self.create_club()
        self.assertEqual(self.create_club(self.b, name="classics circle").status_code, 400)

    def test_join_once_then_leave(self):
        club_id = self.create_club().data["id"]
        self.assertEqual(self.b.post(f"/api/clubs/{club_id}/join/").status_code, 201)
        self.assertEqual(self.b.post(f"/api/clubs/{club_id}/join/").status_code, 400)
        self.assertEqual(Membership.objects.filter(club_id=club_id).count(), 2)
        self.assertTrue(self.b.get(f"/api/clubs/{club_id}/").data["is_member"])
        self.assertEqual(self.b.get("/api/clubs/?mine=true").data["count"], 1)
        self.assertEqual(self.b.post(f"/api/clubs/{club_id}/leave/").status_code, 200)
        self.assertEqual(self.b.post(f"/api/clubs/{club_id}/leave/").status_code, 400)

    def test_creator_cannot_leave(self):
        club_id = self.create_club().data["id"]
        self.assertEqual(self.a.post(f"/api/clubs/{club_id}/leave/").status_code, 400)

    def test_only_creator_can_edit_or_delete(self):
        club_id = self.create_club().data["id"]
        self.assertEqual(self.b.patch(f"/api/clubs/{club_id}/", {"name": "Hacked"}, format="json").status_code, 403)
        self.assertEqual(self.b.delete(f"/api/clubs/{club_id}/").status_code, 403)
        self.assertEqual(self.a.patch(f"/api/clubs/{club_id}/", {"name": "Classics Club"}, format="json").data["name"], "Classics Club")
        self.assertEqual(self.a.delete(f"/api/clubs/{club_id}/").status_code, 204)
        self.assertFalse(BookClub.objects.exists())

    def test_search_and_members_and_404(self):
        club_id = self.create_club().data["id"]
        self.assertEqual(APIClient().get("/api/clubs/?search=classics").data["count"], 1)
        self.assertEqual(APIClient().get("/api/clubs/?search=zzz").data["count"], 0)
        members = APIClient().get(f"/api/clubs/{club_id}/members/").data
        self.assertEqual([m["user"]["username"] for m in members], ["alice"])
        self.assertNotIn("email", members[0]["user"])
        self.assertEqual(self.b.post("/api/clubs/999/join/").status_code, 404)
        self.assertEqual(APIClient().get("/api/clubs/999/members/").status_code, 404)
