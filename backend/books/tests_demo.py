import io

from django.contrib.auth.models import User
from django.core.management import call_command
from django.test import TestCase
from rest_framework.test import APIClient

from clubs.models import BookClub
from discussions.models import Discussion


class SeedDemoTests(TestCase):
    def setUp(self):
        call_command("seed_books", "--skip-texts", stdout=io.StringIO())

    def test_demo_content_is_idempotent_and_removable(self):
        call_command("seed_demo", stdout=io.StringIO())
        clubs, posts = BookClub.objects.count(), Discussion.objects.count()
        self.assertGreaterEqual(clubs, 6)
        self.assertGreaterEqual(posts, 6)
        call_command("seed_demo", stdout=io.StringIO())
        self.assertEqual(BookClub.objects.count(), clubs)
        self.assertEqual(Discussion.objects.count(), posts)
        call_command("seed_demo", "--remove", stdout=io.StringIO())
        self.assertEqual(BookClub.objects.count(), 0)
        self.assertFalse(User.objects.filter(username__startswith="demo_").exists())

    def test_demo_readers_cannot_sign_in(self):
        call_command("seed_demo", stdout=io.StringIO())
        user = User.objects.get(username="demo_amna")
        self.assertFalse(user.has_usable_password())
        response = APIClient().post("/api/auth/login/", {"email": user.email, "password": ""}, format="json")
        self.assertIn(response.status_code, (400, 401))
