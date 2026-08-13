"""
Pure domain rule helpers. These are stateless functions used by the Service
Layer to validate business invariants. They raise domain exceptions on
violation and otherwise return None.
"""
from decimal import Decimal

from domain.exceptions import (
    CurrencyMismatchError,
    InvalidAmountError,
    SelfTransferError,
    WalletClosedError,
    WalletFrozenError,
)
from domain.states import WalletStatus


def assert_positive_amount(amount: Decimal) -> None:
    if amount is None or amount <= Decimal("0"):
        raise InvalidAmountError("Amount must be greater than zero.")


def assert_wallet_operable(wallet) -> None:
    """A wallet must be ACTIVE to accept deposits/withdrawals/transfers."""
    if wallet.status == WalletStatus.FROZEN:
        raise WalletFrozenError(f"Wallet {wallet.id} is frozen.")
    if wallet.status == WalletStatus.CLOSED:
        raise WalletClosedError(f"Wallet {wallet.id} is closed.")


def assert_not_self_transfer(source_wallet_id, destination_wallet_id) -> None:
    if source_wallet_id == destination_wallet_id:
        raise SelfTransferError("Sender and receiver wallets must be different.")


def assert_same_currency(source_currency: str, destination_currency: str) -> None:
    if source_currency != destination_currency:
        raise CurrencyMismatchError(
            f"Cannot transfer between {source_currency} and {destination_currency} wallets."
        )
