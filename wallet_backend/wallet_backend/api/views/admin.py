"""Admin-only endpoints: user/wallet oversight, freeze/unfreeze, adjustments,
failed-transaction investigation."""
from django.contrib.auth import get_user_model
from django_filters import rest_framework as django_filters
from rest_framework import status
from rest_framework.generics import ListAPIView, RetrieveAPIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from api.permissions import IsAdmin
from api.serializers.auth import UserSerializer
from api.serializers.transactions import TransactionDetailSerializer, TransactionSerializer
from api.serializers.wallets import AdjustBalanceSerializer, WalletSerializer
from apps.transactions.models import Transaction
from apps.wallets.models import Wallet
from services.admin_wallet_service import AdminWalletService
from services.transaction_service import TransactionService
from services.wallet_service import WalletService

User = get_user_model()


class AdminUserListView(ListAPIView):
    permission_classes = [IsAuthenticated, IsAdmin]
    serializer_class = UserSerializer
    queryset = User.objects.all().order_by("-created_at")
    filterset_fields = ["role", "status", "is_active"]


class AdminWalletListView(ListAPIView):
    permission_classes = [IsAuthenticated, IsAdmin]
    serializer_class = WalletSerializer
    queryset = Wallet.objects.all().order_by("-created_at")
    filterset_fields = ["status", "currency", "user"]


class AdminTransactionFilter(django_filters.FilterSet):
    type = django_filters.CharFilter(field_name="type")
    status = django_filters.CharFilter(field_name="status")
    reference = django_filters.CharFilter(field_name="reference", lookup_expr="icontains")
    date_from = django_filters.DateTimeFilter(field_name="created_at", lookup_expr="gte")
    date_to = django_filters.DateTimeFilter(field_name="created_at", lookup_expr="lte")

    class Meta:
        model = Transaction
        fields = ["type", "status", "reference", "date_from", "date_to"]


class AdminTransactionListView(ListAPIView):
    """GET /api/v1/admin/transactions/ — view all transactions, optionally
    filtered to status=FAILED for investigation."""
    permission_classes = [IsAuthenticated, IsAdmin]
    serializer_class = TransactionSerializer
    filter_backends = [django_filters.DjangoFilterBackend]
    filterset_class = AdminTransactionFilter

    def get_queryset(self):
        return TransactionService().list_all_transactions(requesting_user=self.request.user)


class AdminTransactionDetailView(RetrieveAPIView):
    """GET /api/v1/admin/transactions/{id}/ — investigate a specific
    (typically failed) transaction in full detail, including ledger entries."""
    permission_classes = [IsAuthenticated, IsAdmin]
    serializer_class = TransactionDetailSerializer
    lookup_url_kwarg = "transaction_id"

    def get_object(self):
        return TransactionService().get_transaction(
            transaction_id=self.kwargs["transaction_id"], requesting_user=self.request.user
        )


class AdminWalletFreezeView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def post(self, request, wallet_id):
        wallet = AdminWalletService().freeze_wallet(wallet_id=wallet_id, admin_user=request.user)
        return Response({"success": True, "wallet": WalletSerializer(wallet).data})


class AdminWalletUnfreezeView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def post(self, request, wallet_id):
        wallet = AdminWalletService().unfreeze_wallet(wallet_id=wallet_id, admin_user=request.user)
        return Response({"success": True, "wallet": WalletSerializer(wallet).data})


class AdminWalletAdjustBalanceView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def post(self, request, wallet_id):
        serializer = AdjustBalanceSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        txn = AdminWalletService().adjust_balance(
            wallet_id=wallet_id, admin_user=request.user,
            amount=data["amount"], reason=data["reason"],
        )
        return Response(
            {"success": True, "transaction": TransactionSerializer(txn).data},
            status=status.HTTP_201_CREATED,
        )
