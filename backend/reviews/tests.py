from django.test import TestCase
from rest_framework.test import APIClient

from clubs.models import BookClub, Membership
from config.testutils import client_for, make_book, make_user


class ReviewTests(TestCase):  # FR-09
    def setUp(self):
        self.alice, self.bob = make_user("alice"), make_user("bob")
        self.book = make_book()
        self.a, self.b = client_for(self.alice), client_for(self.bob)
        self.url = f"/api/books/{self.book.id}/reviews/"

    def test_rating_bounds(self):
        for bad in (0, 6, "x"):
            self.assertEqual(self.a.post(self.url, {"rating": bad, "text": "t"}, format="json").status_code, 400)
        for good in (1, 5):
            client = client_for(make_user(f"u{good}"))
            self.assertEqual(client.post(self.url, {"rating": good, "text": "ok"}, format="json").status_code, 201)

    def test_review_requires_login(self):
        self.assertEqual(APIClient().post(self.url, {"rating": 4}, format="json").status_code, 401)

    def test_one_review_per_user_and_stats(self):
        self.assertEqual(self.a.post(self.url, {"rating": 5, "text": "Great"}, format="json").status_code, 201)
        self.assertEqual(self.a.post(self.url, {"rating": 3, "text": "Again"}, format="json").status_code, 400)
        self.b.post(self.url, {"rating": 3, "text": "Fine"}, format="json")
        book = APIClient().get(f"/api/books/{self.book.id}/").data
        self.assertEqual(book["avg_rating"], 4.0)
        self.assertEqual(book["review_count"], 2)
        self.assertEqual(len(APIClient().get(self.url).data), 2)

    def test_only_owner_edits_or_deletes(self):
        review_id = self.a.post(self.url, {"rating": 4, "text": "Good"}, format="json").data["id"]
        self.assertEqual(self.b.patch(f"/api/reviews/{review_id}/", {"rating": 1}, format="json").status_code, 403)
        self.assertEqual(self.a.patch(f"/api/reviews/{review_id}/", {"rating": 5}, format="json").data["rating"], 5)
        self.assertEqual(self.b.delete(f"/api/reviews/{review_id}/").status_code, 403)
        self.assertEqual(self.a.delete(f"/api/reviews/{review_id}/").status_code, 204)

    def test_unknown_book_404(self):
        self.assertEqual(self.a.post("/api/books/999/reviews/", {"rating": 4}, format="json").status_code, 404)


class RecommendationTests(TestCase):  # FR-10
    def setUp(self):
        self.alice, self.bob, self.carol = make_user("alice"), make_user("bob"), make_user("carol")
        self.book = make_book()
        self.club = BookClub.objects.create(name="Circle", description="d", creator=self.alice)
        Membership.objects.create(user=self.alice, club=self.club, role="admin")
        Membership.objects.create(user=self.bob, club=self.club)
        self.a, self.b, self.c = client_for(self.alice), client_for(self.bob), client_for(self.carol)

    def recommend(self, client, **data):
        return client.post("/api/recommendations/", {"book": self.book.id, **data}, format="json")

    def test_recommend_to_user_with_optional_message(self):
        response = self.recommend(self.a, to_username="BOB", message="  Read this  ")
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["message"], "Read this")
        self.assertEqual(response.data["book_detail"]["title"], self.book.title)
        self.assertEqual(self.recommend(self.a, to_username="carol").status_code, 201)  # no message is fine
        received = self.b.get("/api/recommendations/?box=received").data
        self.assertEqual(len(received), 1)
        self.assertEqual(received[0]["from_user"]["username"], "alice")
        self.assertEqual(len(self.a.get("/api/recommendations/?box=sent").data), 2)
        self.assertEqual(len(self.c.get("/api/recommendations/?box=sent").data), 0)

    def test_recommend_to_club(self):
        self.assertEqual(self.recommend(self.a, club=self.club.id).status_code, 201)
        club_box = self.b.get(f"/api/recommendations/?box=club&club={self.club.id}").data
        self.assertEqual(club_box[0]["club_detail"]["name"], "Circle")
        # Outsiders can neither post to nor read the club box.
        self.assertEqual(self.recommend(self.c, club=self.club.id).status_code, 400)
        self.assertEqual(self.c.get(f"/api/recommendations/?box=club&club={self.club.id}").status_code, 404)

    def test_invalid_recommendations(self):
        self.assertEqual(self.recommend(self.a).status_code, 400)                       # no recipient
        self.assertEqual(self.recommend(self.a, to_username="ghost").status_code, 400)  # unknown user
        self.assertEqual(self.recommend(self.a, to_username="alice").status_code, 400)  # self
        self.assertEqual(self.a.get("/api/recommendations/?box=club").status_code, 400)
        self.assertEqual(self.a.get("/api/recommendations/?box=nope").status_code, 400)
        self.assertEqual(APIClient().get("/api/recommendations/").status_code, 401)
