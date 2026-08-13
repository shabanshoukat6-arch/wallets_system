"""Customer-facing transaction history & detail endpoints."""
from django_filters import rest_framework as django_filters
from rest_framework.generics import ListAPIView, RetrieveAPIView
from rest_framework.permissions import IsAuthenticated

from apps.transactions.models import Transaction
from api.serializers.transactions import TransactionDetailSerializer, TransactionSerializer
from services.transaction_service import TransactionService


class TransactionFilter(django_filters.FilterSet):
    type = django_filters.CharFilter(field_name="type")
    status = django_filters.CharFilter(field_name="status")
    reference = django_filters.CharFilter(field_name="reference", lookup_expr="icontains")
    date_from = django_filters.DateTimeFilter(field_name="created_at", lookup_expr="gte")
    date_to = django_filters.DateTimeFilter(field_name="created_at", lookup_expr="lte")
    amount_min = django_filters.NumberFilter(field_name="amount", lookup_expr="gte")
    amount_max = django_filters.NumberFilter(field_name="amount", lookup_expr="lte")

    class Meta:
        model = Transaction
        fields = ["type", "status", "reference", "date_from", "date_to", "amount_min", "amount_max"]


class MyTransactionListView(ListAPIView):
    """GET /api/v1/wallet/transactions/?wallet_id=&type=&status=&date_from=&date_to=&amount_min=&amount_max=&reference="""
    permission_classes = [IsAuthenticated]
    serializer_class = TransactionSerializer
    filter_backends = [django_filters.DjangoFilterBackend]
    filterset_class = TransactionFilter

    def get_queryset(self):
        wallet_id = self.request.query_params.get("wallet_id")
        if wallet_id:
            return TransactionService().list_wallet_transactions(
                wallet_id=wallet_id, requesting_user=self.request.user
            )
        # No wallet_id: aggregate across all of the user's own wallets.
        from repositories.wallet_repository import WalletRepository
        from django.db.models import Q

        wallet_ids = list(
            WalletRepository().list_for_user(self.request.user.id).values_list("id", flat=True)
        )
        return Transaction.objects.filter(
            Q(source_wallet_id__in=wallet_ids) | Q(destination_wallet_id__in=wallet_ids)
        ).order_by("-created_at")


class TransactionDetailView(RetrieveAPIView):
    """GET /api/v1/wallet/transactions/{id}/"""
    permission_classes = [IsAuthenticated]
    serializer_class = TransactionDetailSerializer
    lookup_url_kwarg = "transaction_id"

    def get_object(self):
        return TransactionService().get_transaction(
            transaction_id=self.kwargs["transaction_id"], requesting_user=self.request.user
        )
