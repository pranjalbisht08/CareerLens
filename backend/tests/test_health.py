from rest_framework.test import APITestCase
from django.contrib.auth import get_user_model


class HealthCheckTests(APITestCase):
    def test_health_check_is_public_and_returns_service_status(self):
        response = self.client.get("/api/v1/health/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"status": "ok", "service": "careerlens-api"})


class JWTEndpointTests(APITestCase):
    def test_user_can_obtain_jwt_pair(self):
        user = get_user_model().objects.create_user(username="sample", password="secure-pass-123")

        response = self.client.post("/api/v1/auth/token/", {"username": user.username, "password": "secure-pass-123"}, format="json")

        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)
