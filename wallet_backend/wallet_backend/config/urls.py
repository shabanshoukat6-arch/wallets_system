"""
config/urls.py — root URL configuration.

DEVELOPED BY: MUHAMMAD SHABAN SHOUKAT
"""
from django.conf import settings
from django.contrib import admin
from django.urls import include, path
from drf_yasg import openapi
from drf_yasg.views import get_schema_view
from rest_framework import permissions

schema_view = get_schema_view(
    openapi.Info(
        title="Digital Wallet & Money Transfer System API",
        default_version="v1",
        description="Backend API for wallet creation, deposits, withdrawals, "
                     "transfers, transaction history, and admin wallet oversight.\n\n"
                     f"Developed by {settings.APP_DEVELOPER}.",
    ),
    public=True,
    permission_classes=[permissions.AllowAny],
)

urlpatterns = [
    path("admin/", admin.site.urls),

    path("api/v1/auth/", include("api.urls.auth")),
    path("api/v1/wallet/", include("api.urls.wallets")),
    path("api/v1/admin/", include("api.urls.admin")),
    path("api/v1/config/", include("api.urls.config")),

    path("swagger.json", schema_view.without_ui(cache_timeout=0), name="schema-json"),
    path("swagger/", schema_view.with_ui("swagger", cache_timeout=0), name="schema-swagger-ui"),
    path("redoc/", schema_view.with_ui("redoc", cache_timeout=0), name="schema-redoc"),
]
