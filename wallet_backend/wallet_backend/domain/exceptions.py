"""
Domain-level business exceptions for the Digital Wallet & Money Transfer System.

These exceptions represent business-rule violations. They are raised from the
Service Layer and translated into clean HTTP responses by
`api.exception_handler.custom_exception_handler`. They must never leak stack
traces, internal secrets, or ORM details to API consumers.
"""


class DomainError(Exception):
    """Base class for all domain/business exceptions."""

    default_message = "A business rule was violated."
    error_code = "DOMAIN_ERROR"
    http_status = 400

    def __init__(self, message: str = None, **context):
        self.message = message or self.default_message
        self.context = context
        super().__init__(self.message)


class WalletNotFoundError(DomainError):
    default_message = "Wallet not found."
    error_code = "WALLET_NOT_FOUND"
    http_status = 404


class UserNotFoundError(DomainError):
    default_message = "User not found."
    error_code = "USER_NOT_FOUND"
    http_status = 404


class WalletFrozenError(DomainError):
    default_message = "Wallet is frozen and cannot process financial operations."
    error_code = "WALLET_FROZEN"
    http_status = 409


class WalletClosedError(DomainError):
    default_message = "Wallet is closed and cannot process financial operations."
    error_code = "WALLET_CLOSED"
    http_status = 409


class WalletAlreadyExistsError(DomainError):
    default_message = "An active wallet already exists for this currency."
    error_code = "WALLET_ALREADY_EXISTS"
    http_status = 409


class InsufficientBalanceError(DomainError):
    default_message = "Insufficient wallet balance."
    error_code = "INSUFFICIENT_BALANCE"
    http_status = 422


class InvalidAmountError(DomainError):
    default_message = "Amount must be a positive value."
    error_code = "INVALID_AMOUNT"
    http_status = 422


class InvalidCurrencyError(DomainError):
    default_message = "Currency is invalid or unsupported."
    error_code = "INVALID_CURRENCY"
    http_status = 422


class CurrencyMismatchError(DomainError):
    default_message = "Sender and receiver wallet currencies do not match."
    error_code = "CURRENCY_MISMATCH"
    http_status = 422


class DailyLimitExceededError(DomainError):
    default_message = "This operation would exceed the configured daily limit."
    error_code = "DAILY_LIMIT_EXCEEDED"
    http_status = 422


class SingleTransactionLimitExceededError(DomainError):
    default_message = "This operation exceeds the maximum allowed for a single transaction."
    error_code = "SINGLE_LIMIT_EXCEEDED"
    http_status = 422


class DuplicateTransactionError(DomainError):
    default_message = "A duplicate transaction was detected."
    error_code = "DUPLICATE_TRANSACTION"
    http_status = 409


class SelfTransferError(DomainError):
    default_message = "Cannot transfer to the same wallet."
    error_code = "SELF_TRANSFER"
    http_status = 422


class InvalidTransactionStateError(DomainError):
    default_message = "Invalid transaction state transition."
    error_code = "INVALID_TRANSACTION_STATE"
    http_status = 409


class PermissionDeniedDomainError(DomainError):
    default_message = "You do not have permission to perform this operation."
    error_code = "PERMISSION_DENIED"
    http_status = 403


class IdempotencyConflictError(DomainError):
    """
    Raised when an idempotency key is reused with a different request payload
    (as opposed to a genuine retry of the same request, which should return
    the cached result rather than raising).
    """

    default_message = "Idempotency key was already used with a different request payload."
    error_code = "IDEMPOTENCY_CONFLICT"
    http_status = 409
