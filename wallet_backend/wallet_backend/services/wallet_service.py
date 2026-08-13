"""WalletService — wallet creation, viewing, and status inspection."""
from domain.exceptions import (
    PermissionDeniedDomainError,
    WalletAlreadyExistsError,
    WalletNotFoundError,
)
from repositories.wallet_repository import WalletRepository


class WalletService:
    def __init__(self, wallet_repository: WalletRepository = None):
        self.wallet_repository = wallet_repository or WalletRepository()

    def create_wallet(self, *, user, currency):
        existing = self.wallet_repository.get_active_wallet_for_currency(user.id, currency)
        if existing:
            raise WalletAlreadyExistsError(
                f"User already has an active {currency} wallet.", wallet_id=existing.id
            )
        return self.wallet_repository.create(user_id=user.id, currency=currency)

    def get_wallet(self, *, wallet_id, requesting_user):
        wallet = self.wallet_repository.get_by_id(wallet_id)
        if not wallet:
            raise WalletNotFoundError(f"Wallet {wallet_id} does not exist.")
        self._assert_owns_or_admin(wallet, requesting_user)
        return wallet

    def list_wallets(self, *, requesting_user):
        if requesting_user.is_admin:
            return self.wallet_repository.list_all()
        return self.wallet_repository.list_for_user(requesting_user.id)

    def _assert_owns_or_admin(self, wallet, requesting_user):
        if requesting_user.is_admin:
            return
        if wallet.user_id != requesting_user.id:
            raise PermissionDeniedDomainError("You do not have access to this wallet.")
