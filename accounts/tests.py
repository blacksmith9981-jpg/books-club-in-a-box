from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework.test import APIClient

from config.testutils import PASSWORD, client_for, make_user


class RegistrationTests(TestCase):  # FR-01, NFR-01
    def setUp(self):
        self.client = APIClient()

    def register(self, **data):
        body = {"username": "alice", "email": "alice@example.com", "password": PASSWORD, **data}
        return self.client.post("/api/auth/register/", body, format="json")

    def test_register_creates_account_with_hashed_password(self):
        response = self.register()
        self.assertEqual(response.status_code, 201)
        self.assertNotIn("password", response.data)
        user = User.objects.get(username="alice")
        self.assertNotEqual(user.password, PASSWORD)
        self.assertTrue(user.password.startswith("pbkdf2_"))
        self.assertTrue(hasattr(user, "profile"))

    def test_email_is_normalized_to_lowercase(self):
        self.register(email="Alice@Example.COM")
        self.assertEqual(User.objects.get(username="alice").email, "alice@example.com")

    def test_duplicate_email_rejected_case_insensitive(self):
        self.register()
        response = self.register(username="alice2", email="ALICE@example.com")
        self.assertEqual(response.status_code, 400)
        self.assertIn("email", response.data)

    def test_duplicate_username_rejected_case_insensitive(self):
        self.register()
        response = self.register(username="ALICE", email="other@example.com")
        self.assertEqual(response.status_code, 400)
        self.assertIn("username", response.data)

    def test_weak_passwords_rejected(self):
        for weak in ["short1", "12345678901", "password123"]:
            response = self.register(password=weak)
            self.assertEqual(response.status_code, 400, weak)
            self.assertIn("password", response.data)

    def test_missing_fields_rejected(self):
        response = self.client.post("/api/auth/register/", {}, format="json")
        self.assertEqual(response.status_code, 400)
        for field in ("username", "email", "password"):
            self.assertIn(field, response.data)


class LoginLogoutTests(TestCase):  # FR-02
    def setUp(self):
        self.client = APIClient()
        self.user = make_user("alice")

    def login(self, email="alice@example.com", password=PASSWORD):
        return self.client.post("/api/auth/login/", {"email": email, "password": password}, format="json")

    def test_login_with_email_returns_tokens_and_user(self):
        response = self.login(email="ALICE@example.com")
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)
        self.assertEqual(response.data["user"]["username"], "alice")

    def test_wrong_password_and_unknown_email_give_same_error(self):
        wrong = self.login(password="nope-nope-nope")
        unknown = self.login(email="ghost@example.com")
        self.assertEqual(wrong.status_code, 401)
        self.assertEqual(unknown.status_code, 401)
        self.assertEqual(wrong.data["detail"], unknown.data["detail"])

    def test_access_token_unlocks_protected_endpoint(self):
        access = self.login().data["access"]
        self.client.credentials(HTTP_AUTHORIZATION="Bearer " + access)
        self.assertEqual(self.client.get("/api/me/").status_code, 200)

    def test_refresh_rotates_and_logout_blacklists(self):
        tokens = self.login().data
        refreshed = self.client.post("/api/auth/token/refresh/", {"refresh": tokens["refresh"]}, format="json")
        self.assertEqual(refreshed.status_code, 200)
        # Old refresh token no longer works after rotation.
        again = self.client.post("/api/auth/token/refresh/", {"refresh": tokens["refresh"]}, format="json")
        self.assertEqual(again.status_code, 401)

        self.client.credentials(HTTP_AUTHORIZATION="Bearer " + refreshed.data["access"])
        out = self.client.post("/api/auth/logout/", {"refresh": refreshed.data["refresh"]}, format="json")
        self.assertEqual(out.status_code, 200)
        after = self.client.post("/api/auth/token/refresh/", {"refresh": refreshed.data["refresh"]}, format="json")
        self.assertEqual(after.status_code, 401)

    def test_cannot_logout_someone_elses_token(self):
        make_user("bob")
        bob_tokens = self.client.post("/api/auth/login/", {"email": "bob@example.com", "password": PASSWORD}, format="json").data
        alice = client_for(self.user)
        response = alice.post("/api/auth/logout/", {"refresh": bob_tokens["refresh"]}, format="json")
        self.assertEqual(response.status_code, 400)

    def test_logout_requires_login(self):
        self.assertEqual(self.client.post("/api/auth/logout/", {"refresh": "x"}, format="json").status_code, 401)


class ProfileTests(TestCase):  # FR-12
    def setUp(self):
        self.alice = make_user("alice")
        self.bob = make_user("bob")
        self.client = client_for(self.alice)

    def test_profile_requires_login(self):
        self.assertEqual(APIClient().get("/api/me/").status_code, 401)

    def test_view_profile(self):
        data = self.client.get("/api/me/").data
        self.assertEqual(data["username"], "alice")
        self.assertEqual(data["interests"], [])

    def test_update_username_bio_interests_and_reopen(self):
        response = self.client.patch("/api/me/", {
            "username": "alice_reads", "bio": "  Loves classics  ", "interests": ["Classics", "Poetry", "Classics"],
        }, format="json")
        self.assertEqual(response.status_code, 200)
        reopened = self.client.get("/api/me/").data
        self.assertEqual(reopened["username"], "alice_reads")
        self.assertEqual(reopened["bio"], "Loves classics")
        self.assertEqual(reopened["interests"], ["Classics", "Poetry"])

    def test_cannot_take_another_users_username_or_email(self):
        self.assertEqual(self.client.patch("/api/me/", {"username": "BOB"}, format="json").status_code, 400)
        self.assertEqual(self.client.patch("/api/me/", {"email": "bob@example.com"}, format="json").status_code, 400)

    def test_too_many_interests_rejected(self):
        response = self.client.patch("/api/me/", {"interests": [f"g{i}" for i in range(11)]}, format="json")
        self.assertEqual(response.status_code, 400)
