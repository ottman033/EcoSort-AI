"""URL routes for accounts app."""

from django.urls import path

from .views import (
    AdminUserDetailView,
    AdminUserListView,
    LoginView,
    LogoutView,
    PasswordResetView,
    ProfileView,
    RegisterView,
    UserActivityView,
)

urlpatterns = [
    path("register/", RegisterView.as_view(), name="auth-register"),
    path("login/", LoginView.as_view(), name="auth-login"),
    path("logout/", LogoutView.as_view(), name="auth-logout"),
    path("password-reset/", PasswordResetView.as_view(), name="auth-password-reset"),
    path("profile/", ProfileView.as_view(), name="auth-profile"),
    path("activity/", UserActivityView.as_view(), name="auth-activity"),
    path("admin/users/", AdminUserListView.as_view(), name="admin-users-list"),
    path("admin/users/<int:pk>/", AdminUserDetailView.as_view(), name="admin-users-detail"),
]
