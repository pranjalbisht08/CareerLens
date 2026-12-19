from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

User = get_user_model()


class AuthenticationApiTests(APITestCase):
    registration_url = "/api/v1/auth/register/"
    login_url = "/api/v1/auth/login/"
    profile_url = "/api/v1/auth/me/"
    logout_url = "/api/v1/auth/logout/"

    def register(self, email="alex@example.com", password="strong-unique-password", full_name="Alex Rivera"):
        return self.client.post(self.registration_url, {
            "full_name": full_name,
            "email": email,
            "password": password,
        }, format="json")

    def login(self, email="alex@example.com", password="strong-unique-password"):
        return self.client.post(self.login_url, {"email": email, "password": password}, format="json")

    def test_registration_creates_user_with_hashed_password(self):
        response = self.register(email="Alex@Example.com")

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["email"], "alex@example.com")
        self.assertEqual(response.data["full_name"], "Alex Rivera")
        user = User.objects.get(email="alex@example.com")
        self.assertTrue(user.check_password("strong-unique-password"))
        self.assertNotIn("password", response.data)

    def test_duplicate_email_is_rejected_case_insensitively(self):
        self.register()

        response = self.register(email="ALEX@EXAMPLE.COM")

        self.assertEqual(response.status_code, 400)
        self.assertIn("email", response.data)
        self.assertEqual(User.objects.filter(email__iexact="alex@example.com").count(), 1)

    def test_invalid_email_and_weak_password_are_rejected(self):
        invalid_email = self.register(email="not-an-email")
        weak_password = self.register(email="new@example.com", password="password")

        self.assertEqual(invalid_email.status_code, 400)
        self.assertIn("email", invalid_email.data)
        self.assertEqual(weak_password.status_code, 400)
        self.assertIn("password", weak_password.data)

    def test_login_issues_tokens_and_invalid_credentials_are_rejected(self):
        self.register()

        valid = self.login(email="ALEX@EXAMPLE.COM")
        invalid = self.login(password="incorrect-password")

        self.assertEqual(valid.status_code, 200)
        self.assertIn("access", valid.data)
        self.assertIn("refresh", valid.data)
        self.assertEqual(invalid.status_code, 401)

    def test_authenticated_profile_uses_token_user_and_hides_sensitive_fields(self):
        self.register()
        tokens = self.login().data
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens['access']}")

        response = self.client.get(self.profile_url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["email"], "alex@example.com")
        self.assertEqual(response.data["full_name"], "Alex Rivera")
        self.assertNotIn("username", response.data)
        self.assertNotIn("password", response.data)

    def test_private_profile_requires_valid_token(self):
        self.assertEqual(self.client.get(self.profile_url).status_code, 401)

        self.client.credentials(HTTP_AUTHORIZATION="Bearer invalid-token")
        self.assertEqual(self.client.get(self.profile_url).status_code, 401)

    def test_logout_blacklists_only_the_current_users_refresh_token(self):
        self.register()
        tokens = self.login().data
        other = User.objects.create_user(username="other@example.com", email="other@example.com", password="another-strong-password")
        other_refresh = str(RefreshToken.for_user(other))
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens['access']}")

        forbidden = self.client.post(self.logout_url, {"refresh": other_refresh}, format="json")
        logged_out = self.client.post(self.logout_url, {"refresh": tokens["refresh"]}, format="json")
        refresh_after_logout = self.client.post("/api/v1/auth/token/refresh/", {"refresh": tokens["refresh"]}, format="json")

        self.assertEqual(forbidden.status_code, 403)
        self.assertEqual(logged_out.status_code, 205)
        self.assertEqual(refresh_after_logout.status_code, 401)
