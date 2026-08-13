"""Wallet configuration (limits) endpoints."""
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from api.permissions import IsAdmin
from api.serializers.admin import WalletConfigurationSerializer
from apps.wallets.models import CURRENCY_CHOICES
from services.configuration_service import ConfigurationService


class WalletConfigurationView(APIView):
    """
    GET  /api/v1/config/limits/{currency}/  — any authenticated user may
         view the currently effective limits for a currency.
    PUT  /api/v1/config/limits/{currency}/  — admin-only: create/update the
         configured limits for a currency.
    """
    permission_classes = [IsAuthenticated]

    def get_permissions(self):
        if self.request.method == "PUT":
            return [IsAuthenticated(), IsAdmin()]
        return [IsAuthenticated()]

    def get(self, request, currency):
        config = ConfigurationService().get_limits(currency)
        return Response({"success": True, "limits": WalletConfigurationSerializer(config).data})

    def put(self, request, currency):
        serializer = WalletConfigurationSerializer(data={**request.data, "currency": currency})
        serializer.is_valid(raise_exception=True)
        data = dict(serializer.validated_data)
        data.pop("currency", None)
        config = ConfigurationService().set_limits(currency, **data)
        return Response({"success": True, "limits": WalletConfigurationSerializer(config).data})
