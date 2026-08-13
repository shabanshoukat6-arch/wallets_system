"""TransactionService — read-side operations: history, filtering, detail lookup."""
from domain.exceptions import (
    PermissionDeniedDomainError,
    WalletNotFoundError,
)
from repositories.transaction_repository import TransactionRepository
from repositories.wallet_repository import WalletRepository


class TransactionService:
    def __init__(self, transaction_repository: TransactionRepository = None,
                 wallet_repository: WalletRepository = None):
        self.transaction_repository = transaction_repository or TransactionRepository()
        self.wallet_repository = wallet_repository or WalletRepository()

    def get_transaction(self, *, transaction_id, requesting_user):
        txn = self.transaction_repository.get_by_id(transaction_id)
        if not txn:
            from domain.exceptions import DomainError
            raise DomainError("Transaction not found.", http_status=404)
        self._assert_visible(txn, requesting_user)
        return txn

    def list_wallet_transactions(self, *, wallet_id, requesting_user, filters=None):
        wallet = self.wallet_repository.get_by_id(wallet_id)
        if not wallet:
            raise WalletNotFoundError(f"Wallet {wallet_id} does not exist.")
        if not requesting_user.is_admin and wallet.user_id != requesting_user.id:
            raise PermissionDeniedDomainError("You do not have access to this wallet's transactions.")
        return self.transaction_repository.list_for_wallet(wallet_id, **(filters or {}))

    def list_all_transactions(self, *, requesting_user, filters=None):
        """Admin-only global transaction listing."""
        if not requesting_user.is_admin:
            raise PermissionDeniedDomainError("Only admins may list all transactions.")
        return self.transaction_repository.list_all(**(filters or {}))

    def _assert_visible(self, txn, requesting_user):
        if requesting_user.is_admin:
            return
        owned_wallet_ids = set(
            self.wallet_repository.list_for_user(requesting_user.id).values_list("id", flat=True)
        )
        if txn.source_wallet_id not in owned_wallet_ids and txn.destination_wallet_id not in owned_wallet_ids:
            raise PermissionDeniedDomainError("You do not have access to this transaction.")
