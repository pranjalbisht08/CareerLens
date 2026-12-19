from django.urls import path

from .views import CurrentProfileView, LoginView, LogoutView, RegistrationView

urlpatterns = [
    path("register/", RegistrationView.as_view(), name="register"),
    path("login/", LoginView.as_view(), name="login"),
    path("logout/", LogoutView.as_view(), name="logout"),
    path("me/", CurrentProfileView.as_view(), name="current-profile"),
]
