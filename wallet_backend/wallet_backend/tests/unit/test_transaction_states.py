import pytest

from domain.exceptions import InvalidTransactionStateError
from domain.states import TransactionStatus, assert_valid_transition


def test_pending_to_completed_allowed():
    assert_valid_transition(TransactionStatus.PENDING, TransactionStatus.COMPLETED)


def test_pending_to_failed_allowed():
    assert_valid_transition(TransactionStatus.PENDING, TransactionStatus.FAILED)


def test_pending_to_cancelled_allowed():
    assert_valid_transition(TransactionStatus.PENDING, TransactionStatus.CANCELLED)


def test_completed_to_pending_disallowed():
    with pytest.raises(InvalidTransactionStateError):
        assert_valid_transition(TransactionStatus.COMPLETED, TransactionStatus.PENDING)


def test_completed_to_failed_disallowed():
    with pytest.raises(InvalidTransactionStateError):
        assert_valid_transition(TransactionStatus.COMPLETED, TransactionStatus.FAILED)


def test_failed_to_completed_disallowed():
    with pytest.raises(InvalidTransactionStateError):
        assert_valid_transition(TransactionStatus.FAILED, TransactionStatus.COMPLETED)
