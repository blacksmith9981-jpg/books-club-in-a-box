from django.test import TestCase
from rest_framework.test import APIClient

from clubs.models import BookClub, Membership
from config.testutils import make_book, make_user
from readinglist.models import ReadingListItem
from reviews.models import Review


class PublicProfileTests(TestCase):
    def setUp(self):
        self.amna = make_user("amna")
        self.amna.profile.bio = "Slow reader."
        self.amna.profile.interests = ["Classics"]
        self.amna.profile.save()
        self.emma, self.dune = make_book("Emma"), make_book("Dune")
        ReadingListItem.objects.create(user=self.amna, book=self.emma, status="reading")
        ReadingListItem.objects.create(user=self.amna, book=self.dune, status="finished")
        Review.objects.create(user=self.amna, book=self.dune, rating=5, text="Spice!")
        club = BookClub.objects.create(name="Circle", description="d", creator=self.amna, current_book=self.emma)
        Membership.objects.create(user=self.amna, club=club, role="admin")

    def test_anyone_sees_profile_without_email(self):
        response = APIClient().get("/api/readers/AMNA/")  # case-insensitive
        self.assertEqual(response.status_code, 200)
        data = response.data
        self.assertNotIn("email", data)
        self.assertNotIn("amna@example.com", str(data))
        self.assertEqual(data["bio"], "Slow reader.")
        self.assertEqual(data["stats"], {"shelf": 2, "finished": 1, "reviews": 1, "clubs": 1})
        self.assertEqual([b["title"] for b in data["currently_reading"]], ["Emma"])
        self.assertEqual(data["clubs"][0]["name"], "Circle")
        self.assertEqual(data["clubs"][0]["current_book"]["title"], "Emma")
        self.assertEqual(data["recent_reviews"][0]["book"]["title"], "Dune")

    def test_unknown_or_inactive_reader_is_404(self):
        self.assertEqual(APIClient().get("/api/readers/nobody/").status_code, 404)
        self.amna.is_active = False
        self.amna.save()
        self.assertEqual(APIClient().get("/api/readers/amna/").status_code, 404)
