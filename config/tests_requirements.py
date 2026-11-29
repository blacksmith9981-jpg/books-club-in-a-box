"""
Acceptance tests: one test per requirement in the project brief (FR-01 to FR-12, NFR-01, NFR-05, NFR-08).
Each test walks through the requirement the way a reader would, using the public API only.
Run:  python manage.py test config.tests_requirements -v 2
"""
from pathlib import Path

from django.conf import settings
from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework.test import APIClient

from books.models import Book
from clubs.models import BookClub, Membership
from config.testutils import PASSWORD, client_for, make_book, make_user


def signed_in(email, password=PASSWORD):
    """A client that logged in through the real login endpoint (real JWT, not a test shortcut)."""
    client = APIClient()
    response = client.post("/api/auth/login/", {"email": email, "password": password}, format="json")
    assert response.status_code == 200, response.data
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {response.data['access']}")
    client.refresh_token = response.data["refresh"]
    return client


class FunctionalRequirements(TestCase):
    def setUp(self):
        self.orwell = make_book("1984", "George Orwell", "Science Fiction", description="A surveillance state.")
        self.austen = make_book("Emma", "Jane Austen", "Classics", description="A matchmaker learns.")

    def test_FR01_register_with_username_email_password_and_reject_duplicate_email(self):
        data = {"username": "reader1", "email": "Reader1@Example.com", "password": "Quiet-Pages-41"}
        self.assertEqual(APIClient().post("/api/auth/register/", data, format="json").status_code, 201)
        self.assertTrue(User.objects.filter(username="reader1", email="reader1@example.com").exists())
        duplicate = {"username": "reader2", "email": "READER1@example.com", "password": "Quiet-Pages-41"}
        response = APIClient().post("/api/auth/register/", duplicate, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertIn("email", response.data)

    def test_FR02_login_with_email_and_password_invalid_rejected_with_message(self):
        make_user("alice")
        client = signed_in("alice@example.com")
        self.assertEqual(client.get("/api/me/").data["username"], "alice")  # session gives access to reader features
        wrong = APIClient().post("/api/auth/login/", {"email": "alice@example.com", "password": "nope"}, format="json")
        self.assertEqual(wrong.status_code, 401)
        self.assertEqual(str(wrong.data["detail"]), "Invalid email or password.")

    def test_FR03_browse_catalog_shows_title_author_genre_description(self):
        listing = APIClient().get("/api/books/").data
        self.assertEqual(listing["count"], 2)
        for book in listing["results"]:
            for field in ("title", "author", "genre", "description"):
                self.assertTrue(book[field], f"{field} missing")
        detail = APIClient().get(f"/api/books/{self.orwell.id}/").data
        self.assertEqual((detail["title"], detail["author"], detail["genre"]), ("1984", "George Orwell", "Science Fiction"))

    def test_FR04_search_by_title_or_author(self):
        by_title = APIClient().get("/api/books/?search=1984").data["results"]
        by_author = APIClient().get("/api/books/?search=austen").data["results"]
        nothing = APIClient().get("/api/books/?search=zzzz").data
        self.assertEqual([b["title"] for b in by_title], ["1984"])
        self.assertEqual([b["title"] for b in by_author], ["Emma"])
        self.assertEqual(nothing["count"], 0)

    def test_FR05_logged_in_user_creates_club_with_name_and_description(self):
        alice = client_for(make_user("alice"))
        response = alice.post("/api/clubs/", {"name": "Night Owls", "description": "Late chapters."}, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertTrue(Membership.objects.filter(club_id=response.data["id"], user__username="alice").exists())
        self.assertEqual(APIClient().post("/api/clubs/", {"name": "X", "description": "Y"}, format="json").status_code, 401)
        self.assertEqual(alice.post("/api/clubs/", {"name": "No description"}, format="json").status_code, 400)

    def test_FR06_join_club_and_view_its_discussions(self):
        founder, bob = make_user("founder"), make_user("bob")
        club = BookClub.objects.create(name="Circle", description="d", creator=founder)
        Membership.objects.create(user=founder, club=club, role="admin")
        client_for(founder).post(f"/api/clubs/{club.id}/discussions/", {"content": "Welcome!"}, format="json")
        bob_client = client_for(bob)
        self.assertIn(bob_client.post(f"/api/clubs/{club.id}/join/").status_code, (200, 201))
        self.assertTrue(bob_client.get(f"/api/clubs/{club.id}/").data["is_member"])
        posts = bob_client.get(f"/api/clubs/{club.id}/discussions/").data["results"]
        self.assertEqual([p["content"] for p in posts], ["Welcome!"])

    def test_FR07_members_start_discussions_non_members_cannot(self):
        founder, outsider = make_user("founder"), make_user("outsider")
        club = BookClub.objects.create(name="Circle", description="d", creator=founder)
        Membership.objects.create(user=founder, club=club, role="admin")
        url = f"/api/clubs/{club.id}/discussions/"
        created = client_for(founder).post(url, {"title": "Chapter 3", "content": "That twist!"}, format="json")
        self.assertEqual(created.status_code, 201)
        self.assertEqual(client_for(outsider).post(url, {"content": "Let me in"}, format="json").status_code, 403)

    def test_FR08_members_comment_and_see_others_comments(self):
        a, b = make_user("a"), make_user("b")
        club = BookClub.objects.create(name="Circle", description="d", creator=a)
        for user in (a, b):
            Membership.objects.create(user=user, club=club)
        post_id = client_for(a).post(f"/api/clubs/{club.id}/discussions/", {"content": "Thoughts?"}, format="json").data["id"]
        self.assertEqual(client_for(b).post(f"/api/discussions/{post_id}/comments/", {"content": "Loved it"}, format="json").status_code, 201)
        comments = client_for(a).get(f"/api/discussions/{post_id}/comments/").data
        self.assertEqual([(c["author"]["username"], c["content"]) for c in comments], [("b", "Loved it")])

    def test_FR09_rate_one_to_five_and_write_review(self):
        alice = client_for(make_user("alice"))
        url = f"/api/books/{self.orwell.id}/reviews/"
        self.assertEqual(alice.post(url, {"rating": 0, "text": "x"}, format="json").status_code, 400)
        self.assertEqual(alice.post(url, {"rating": 6, "text": "x"}, format="json").status_code, 400)
        self.assertEqual(alice.post(url, {"rating": 5, "text": "Chilling."}, format="json").status_code, 201)
        self.assertEqual(APIClient().post(url, {"rating": 3}, format="json").status_code, 401)
        book = APIClient().get(f"/api/books/{self.orwell.id}/").data
        self.assertEqual((book["review_count"], book["avg_rating"]), (1, 5.0))

    def test_FR10_recommend_book_to_reader_with_optional_message(self):
        alice, bob = make_user("alice"), make_user("bob")
        sent = client_for(alice).post("/api/recommendations/", {"book": self.austen.id, "to_username": "bob", "message": "You'll love Emma."}, format="json")
        self.assertEqual(sent.status_code, 201)
        no_message = client_for(alice).post("/api/recommendations/", {"book": self.orwell.id, "to_username": "bob"}, format="json")
        self.assertEqual(no_message.status_code, 201)
        received = client_for(bob).get("/api/recommendations/?box=received").data
        self.assertEqual({r["book_detail"]["title"] for r in received}, {"Emma", "1984"})

    def test_FR11_add_view_remove_reading_list(self):
        alice = client_for(make_user("alice"))
        self.assertEqual(alice.post("/api/reading-list/", {"book": self.orwell.id}, format="json").status_code, 201)
        self.assertEqual([i["book_detail"]["title"] for i in alice.get("/api/reading-list/").data], ["1984"])
        self.assertEqual(alice.delete(f"/api/reading-list/{self.orwell.id}/").status_code, 204)
        self.assertEqual(alice.get("/api/reading-list/").data, [])

    def test_FR12_view_and_update_username_description_interests(self):
        make_user("alice")
        client = signed_in("alice@example.com")
        self.assertEqual(client.get("/api/me/").data["username"], "alice")
        client.patch("/api/me/", {"username": "alice_reads", "bio": "Slow reader.", "interests": ["Classics"]}, format="json")
        reopened = signed_in("alice@example.com").get("/api/me/").data  # "saved changes appear when reopened"
        self.assertEqual((reopened["username"], reopened["bio"], reopened["interests"]), ("alice_reads", "Slow reader.", ["Classics"]))


class NonFunctionalRequirements(TestCase):
    def test_NFR01_passwords_stored_as_salted_hashes_never_shown(self):
        APIClient().post("/api/auth/register/", {"username": "sam", "email": "sam@example.com", "password": "Quiet-Pages-41"}, format="json")
        APIClient().post("/api/auth/register/", {"username": "kim", "email": "kim@example.com", "password": "Quiet-Pages-41"}, format="json")
        sam, kim = User.objects.get(username="sam"), User.objects.get(username="kim")
        self.assertTrue(sam.password.startswith("pbkdf2_sha256$"))
        self.assertNotIn("Quiet-Pages-41", sam.password)
        self.assertNotEqual(sam.password, kim.password)  # same password, different salt
        client = signed_in("sam@example.com", "Quiet-Pages-41")
        self.assertNotIn("password", client.get("/api/me/").data)
        self.assertNotIn("Quiet-Pages-41", str(client.get("/api/me/").content))

    def test_NFR05_review_and_post_survive_logout_and_login(self):
        make_user("alice")
        book = make_book("Dune")
        club = BookClub.objects.create(name="Circle", description="d", creator=User.objects.get(username="alice"))
        Membership.objects.create(user=club.creator, club=club, role="admin")
        client = signed_in("alice@example.com")
        client.post(f"/api/books/{book.id}/reviews/", {"rating": 4, "text": "Sandy."}, format="json")
        client.post(f"/api/clubs/{club.id}/discussions/", {"content": "Spice must flow."}, format="json")
        self.assertEqual(client.post("/api/auth/logout/", {"refresh": client.refresh_token}, format="json").status_code, 200)
        again = signed_in("alice@example.com")
        self.assertEqual(again.get(f"/api/books/{book.id}/reviews/").data[0]["text"], "Sandy.")
        self.assertEqual(again.get(f"/api/clubs/{club.id}/discussions/").data["results"][0]["content"], "Spice must flow.")

    def test_NFR08_features_live_in_separate_modules(self):
        base = Path(settings.BASE_DIR)
        for app in ("accounts", "books", "clubs", "discussions", "reviews", "readinglist"):
            self.assertIn(app, settings.INSTALLED_APPS)
            for part in ("models.py", "views.py", "urls.py", "serializers.py"):
                self.assertTrue((base / app / part).exists(), f"{app}/{part} missing")
            self.assertTrue(list((base / app).glob("tests*.py")), f"{app} has no tests")
