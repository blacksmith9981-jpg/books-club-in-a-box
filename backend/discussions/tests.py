from django.test import TestCase
from rest_framework.test import APIClient

from clubs.models import BookClub, Membership
from config.testutils import client_for, make_user
from .models import Comment, Discussion


class DiscussionTests(TestCase):  # FR-07, FR-08, NFR-05, decision D4
    def setUp(self):
        self.alice = make_user("alice")   # creator / member
        self.bob = make_user("bob")       # member
        self.carol = make_user("carol")   # outsider
        self.club = BookClub.objects.create(name="Circle", description="d", creator=self.alice)
        Membership.objects.create(user=self.alice, club=self.club, role="admin")
        Membership.objects.create(user=self.bob, club=self.club)
        self.a, self.b, self.c = client_for(self.alice), client_for(self.bob), client_for(self.carol)
        self.url = f"/api/clubs/{self.club.id}/discussions/"

    def post(self, client, **data):
        return client.post(self.url, {"content": "What did you think of the ending?", **data}, format="json")

    def test_member_posts_without_title(self):
        response = self.post(self.b)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["title"], "")
        self.assertEqual(response.data["author"]["username"], "bob")

    def test_non_member_and_anonymous_cannot_post(self):
        self.assertEqual(self.post(self.c).status_code, 403)
        self.assertEqual(self.post(APIClient()).status_code, 401)

    def test_empty_or_too_long_content_rejected(self):
        self.assertEqual(self.post(self.b, content="   ").status_code, 400)
        self.assertEqual(self.post(self.b, content="x" * 2001).status_code, 400)

    def test_anyone_can_read_discussions_and_comments(self):
        discussion_id = self.post(self.b).data["id"]
        self.a.post(f"/api/discussions/{discussion_id}/comments/", {"content": "Loved it"}, format="json")
        listing = APIClient().get(self.url).data
        self.assertEqual(listing["count"], 1)
        self.assertEqual(listing["results"][0]["comment_count"], 1)
        comments = APIClient().get(f"/api/discussions/{discussion_id}/comments/").data
        self.assertEqual(comments[0]["content"], "Loved it")

    def test_comment_rules(self):
        discussion_id = self.post(self.b).data["id"]
        url = f"/api/discussions/{discussion_id}/comments/"
        self.assertEqual(self.a.post(url, {"content": "Agreed"}, format="json").status_code, 201)
        self.assertEqual(self.c.post(url, {"content": "Outsider"}, format="json").status_code, 403)
        self.assertEqual(self.a.post(url, {"content": ""}, format="json").status_code, 400)
        self.assertEqual(Comment.objects.get().discussion_id, discussion_id)

    def test_only_author_can_edit_or_delete(self):
        discussion_id = self.post(self.b).data["id"]
        comment_id = self.a.post(f"/api/discussions/{discussion_id}/comments/", {"content": "Hi"}, format="json").data["id"]
        self.assertEqual(self.a.patch(f"/api/discussions/{discussion_id}/", {"content": "x"}, format="json").status_code, 403)
        self.assertEqual(self.b.patch(f"/api/discussions/{discussion_id}/", {"content": "Edited"}, format="json").status_code, 200)
        self.assertEqual(self.b.delete(f"/api/comments/{comment_id}/").status_code, 403)
        self.assertEqual(self.a.patch(f"/api/comments/{comment_id}/", {"content": "Hello"}, format="json").status_code, 200)
        self.assertEqual(self.a.delete(f"/api/comments/{comment_id}/").status_code, 204)
        self.assertEqual(self.b.delete(f"/api/discussions/{discussion_id}/").status_code, 204)

    def test_posts_persist_after_author_leaves(self):
        self.post(self.b)
        self.b.post(f"/api/clubs/{self.club.id}/leave/")
        self.assertEqual(Discussion.objects.count(), 1)

    def test_unknown_club_or_discussion_404(self):
        self.assertEqual(APIClient().get("/api/clubs/999/discussions/").status_code, 404)
        self.assertEqual(APIClient().get("/api/discussions/999/comments/").status_code, 404)
