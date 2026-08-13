from django.urls import path

from api.views.config import WalletConfigurationView

urlpatterns = [
    path("limits/<str:currency>/", WalletConfigurationView.as_view(), name="config-limits"),
]
