"""
Customer-facing wallet endpoints.

Views call services only — no business logic lives here.
"""

from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from drf_yasg import openapi
from drf_yasg.utils import swagger_auto_schema

from api.serializers.wallets import (
    DepositSerializer,
    TransferSerializer,
    WalletCreateSerializer,
    WalletSerializer,
    WithdrawSerializer,
)

from api.serializers.transactions import TransactionSerializer

from services.deposit_service import DepositService
from services.transfer_service import TransferService
from services.wallet_service import WalletService
from services.withdrawal_service import WithdrawalService


# ============================================================
# COMMON SWAGGER PARAMETERS
# ============================================================

idempotency_key_parameter = openapi.Parameter(
    name="Idempotency-Key",
    in_=openapi.IN_HEADER,
    description=(
        "Unique key for safely retrying the same transaction. "
        "Use a different value for every new transaction."
    ),
    type=openapi.TYPE_STRING,
    required=False,
)


# ============================================================
# WALLET LIST / CREATE
# ============================================================

class WalletListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    @swagger_auto_schema(
        operation_summary="List user's wallets",
        operation_description=(
            "Returns all wallets belonging to the currently authenticated user."
        ),
        responses={
            200: openapi.Response(
                description="Wallet list retrieved successfully",
                schema=openapi.Schema(
                    type=openapi.TYPE_OBJECT,
                    properties={
                        "success": openapi.Schema(
                            type=openapi.TYPE_BOOLEAN
                        ),
                        "wallets": openapi.Schema(
                            type=openapi.TYPE_ARRAY,
                            items=openapi.Schema(
                                type=openapi.TYPE_OBJECT
                            )
                        ),
                    },
                ),
            ),
            401: "Authentication credentials were not provided.",
        },
    )
    def get(self, request):
        wallets = WalletService().list_wallets(
            requesting_user=request.user
        )

        return Response({
            "success": True,
            "wallets": WalletSerializer(
                wallets,
                many=True
            ).data
        })

    @swagger_auto_schema(
        operation_summary="Create wallet",
        operation_description=(
            "Creates a new wallet for the currently authenticated user."
        ),
        request_body=WalletCreateSerializer,
        responses={
            201: openapi.Response(
                description="Wallet created successfully",
                schema=WalletSerializer
            ),
            400: "Invalid wallet data.",
            401: "Authentication credentials were not provided.",
        },
    )
    def post(self, request):
        serializer = WalletCreateSerializer(
            data=request.data
        )
        serializer.is_valid(raise_exception=True)

        wallet = WalletService().create_wallet(
            user=request.user,
            currency=serializer.validated_data["currency"]
        )

        return Response(
            {
                "success": True,
                "wallet": WalletSerializer(wallet).data
            },
            status=status.HTTP_201_CREATED
        )


# ============================================================
# WALLET DETAIL
# ============================================================

class WalletDetailView(APIView):
    permission_classes = [IsAuthenticated]

    @swagger_auto_schema(
        operation_summary="Get wallet details",
        operation_description=(
            "Returns details of a wallet owned by the authenticated user."
        ),
        responses={
            200: openapi.Response(
                description="Wallet details retrieved successfully",
                schema=WalletSerializer
            ),
            401: "Authentication credentials were not provided.",
            404: "Wallet not found.",
        },
    )
    def get(self, request, wallet_id):
        wallet = WalletService().get_wallet(
            wallet_id=wallet_id,
            requesting_user=request.user
        )

        return Response({
            "success": True,
            "wallet": WalletSerializer(wallet).data
        })


# ============================================================
# DEPOSIT
# ============================================================

class DepositView(APIView):
    permission_classes = [IsAuthenticated]

    @swagger_auto_schema(
        operation_summary="Deposit money",
        operation_description=(
            "Deposits money into the authenticated user's wallet. "
            "Use a unique Idempotency-Key for each new transaction."
        ),
        request_body=DepositSerializer,
        manual_parameters=[
            idempotency_key_parameter
        ],
        responses={
            201: openapi.Response(
                description="Deposit transaction created successfully",
                schema=TransactionSerializer
            ),
            400: "Invalid deposit data.",
            401: "Authentication credentials were not provided.",
            404: "Wallet not found.",
            409: "Duplicate transaction.",
        },
    )
    def post(self, request):
        serializer = DepositSerializer(
            data=request.data
        )
        serializer.is_valid(raise_exception=True)

        data = serializer.validated_data

        txn = DepositService().deposit(
            wallet_id=data["wallet_id"],
            user=request.user,
            amount=data["amount"],
            description=data.get("description", ""),
            idempotency_key=request.headers.get(
                "Idempotency-Key"
            ),
        )

        return Response(
            {
                "success": True,
                "transaction": TransactionSerializer(txn).data
            },
            status=status.HTTP_201_CREATED
        )


# ============================================================
# WITHDRAW
# ============================================================

class WithdrawView(APIView):
    permission_classes = [IsAuthenticated]

    @swagger_auto_schema(
        operation_summary="Withdraw money",
        operation_description=(
            "Withdraws money from the authenticated user's wallet. "
            "The wallet must have sufficient balance. "
            "Use a unique Idempotency-Key for each new transaction."
        ),
        request_body=WithdrawSerializer,
        manual_parameters=[
            idempotency_key_parameter
        ],
        responses={
            201: openapi.Response(
                description="Withdrawal transaction created successfully",
                schema=TransactionSerializer
            ),
            400: "Invalid withdrawal data.",
            401: "Authentication credentials were not provided.",
            404: "Wallet not found.",
            409: (
                "Duplicate transaction or another business rule conflict."
            ),
        },
    )
    def post(self, request):
        serializer = WithdrawSerializer(
            data=request.data
        )
        serializer.is_valid(raise_exception=True)

        data = serializer.validated_data

        txn = WithdrawalService().withdraw(
            wallet_id=data["wallet_id"],
            user=request.user,
            amount=data["amount"],
            description=data.get("description", ""),
            idempotency_key=request.headers.get(
                "Idempotency-Key"
            ),
        )

        return Response(
            {
                "success": True,
                "transaction": TransactionSerializer(txn).data
            },
            status=status.HTTP_201_CREATED
        )


# ============================================================
# TRANSFER
# ============================================================

class TransferView(APIView):
    permission_classes = [IsAuthenticated]

    @swagger_auto_schema(
        operation_summary="Transfer money",
        operation_description=(
            "Transfers money from the authenticated user's wallet "
            "to another wallet."
        ),
        request_body=TransferSerializer,
        manual_parameters=[
            idempotency_key_parameter
        ],
        responses={
            201: openapi.Response(
                description="Transfer transaction created successfully",
                schema=TransactionSerializer
            ),
            400: "Invalid transfer data.",
            401: "Authentication credentials were not provided.",
            404: "Wallet not found.",
            409: "Duplicate transaction or transfer conflict.",
        },
    )
    def post(self, request):
        serializer = TransferSerializer(
            data=request.data
        )
        serializer.is_valid(raise_exception=True)

        data = serializer.validated_data

        txn = TransferService().transfer(
            sender_wallet_id=data["sender_wallet_id"],
            recipient_wallet_id=data["recipient_wallet_id"],
            user=request.user,
            amount=data["amount"],
            description=data.get("description", ""),
            idempotency_key=request.headers.get(
                "Idempotency-Key"
            ),
        )

        return Response(
            {
                "success": True,
                "transaction": TransactionSerializer(txn).data
            },
            status=status.HTTP_201_CREATED
        )