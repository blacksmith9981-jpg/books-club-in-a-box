from django.test import TestCase
from rest_framework.test import APIClient

from clubs.models import BookClub, Membership
from config.testutils import client_for, make_user
from .models import Comment, Discussion


class LikeTests(TestCase):
    def setUp(self):
        self.alice = make_user("alice")   # member
        self.bob = make_user("bob")       # member
        self.carol = make_user("carol")   # not a member
        self.club = BookClub.objects.create(name="Circle", description="d", creator=self.alice)
        Membership.objects.create(user=self.alice, club=self.club, role="admin")
        Membership.objects.create(user=self.bob, club=self.club)
        self.post = Discussion.objects.create(club=self.club, author=self.alice, content="Thoughts?")
        self.comment = Comment.objects.create(discussion=self.post, author=self.alice, content="Mine first")

    def test_member_likes_once_and_unlikes(self):
        bob = client_for(self.bob)
        url = f"/api/discussions/{self.post.id}/like/"
        self.assertEqual(bob.post(url).data, {"liked": True, "like_count": 1})
        self.assertEqual(bob.post(url).data, {"liked": True, "like_count": 1})  # double click: still one
        self.assertEqual(client_for(self.alice).post(url).data["like_count"], 2)
        self.assertEqual(bob.delete(url).data, {"liked": False, "like_count": 1})

    def test_listing_shows_counts_and_my_like(self):
        client_for(self.bob).post(f"/api/discussions/{self.post.id}/like/")
        client_for(self.bob).post(f"/api/comments/{self.comment.id}/like/")
        url = f"/api/clubs/{self.club.id}/discussions/"
        mine = client_for(self.bob).get(url).data["results"][0]
        self.assertEqual((mine["like_count"], mine["liked"], mine["comment_count"]), (1, True, 1))
        self.assertIsNotNone(mine["last_activity"])
        visitor = APIClient().get(url).data["results"][0]
        self.assertEqual((visitor["like_count"], visitor["liked"]), (1, False))
        reply = client_for(self.bob).get(f"/api/discussions/{self.post.id}/comments/").data[0]
        self.assertEqual((reply["like_count"], reply["liked"]), (1, True))

    def test_outsiders_and_visitors_cannot_like(self):
        self.assertEqual(client_for(self.carol).post(f"/api/discussions/{self.post.id}/like/").status_code, 403)
        self.assertEqual(APIClient().post(f"/api/comments/{self.comment.id}/like/").status_code, 401)
        self.assertEqual(client_for(self.bob).post("/api/discussions/9999/like/").status_code, 404)

    def test_new_post_and_reply_start_with_zero_likes(self):
        bob = client_for(self.bob)
        created = bob.post(f"/api/clubs/{self.club.id}/discussions/", {"content": "New"}, format="json").data
        self.assertEqual((created["like_count"], created["liked"], created["comment_count"]), (0, False, 0))
        reply = bob.post(f"/api/discussions/{self.post.id}/comments/", {"content": "Hi"}, format="json").data
        self.assertEqual((reply["like_count"], reply["liked"]), (0, False))

    def test_discussion_detail_has_counts(self):
        data = APIClient().get(f"/api/discussions/{self.post.id}/").data
        self.assertEqual((data["comment_count"], data["like_count"]), (1, 0))
