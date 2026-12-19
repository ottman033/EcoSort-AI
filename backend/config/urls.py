"""Root URL configuration for EcoSort AI."""

from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.recycling.ui_schema import UISchemaView


class HealthCheckView(APIView):
    """Public health check endpoint."""

    permission_classes = [AllowAny]

    def get(self, request):
        return Response({"status": "ok", "service": "ecosort-ai-backend"})


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", HealthCheckView.as_view(), name="api-health"),
    path("api/ui-schema/", UISchemaView.as_view(), name="api-ui-schema"),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    path("api/auth/", include("apps.accounts.urls")),
    path("api/recycling/", include("apps.recycling.urls")),
    path("api/centers/", include("apps.recycling_locations.urls")),
    path("api/scans/", include("apps.waste_classification.urls")),
    path("api/pickups/", include("apps.pickups.urls")),
    path("api/reports/", include("apps.reports.urls")),
    path("api/material-offers/", include("apps.marketplace.urls")),
    path("api/assistant/", include("apps.ai_agent.urls")),
    path("api/analytics/", include("apps.environmental_analytics.urls")),
    path("api/municipal/", include("apps.environmental_analytics.municipal_urls")),
    path("api/challenges/", include("apps.eco_challenges.urls")),
    path("api/", include("apps.notifications.urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
