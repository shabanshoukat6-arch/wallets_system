"""Settings used for automated tests (pytest / manage.py test)."""
from .base import *  # noqa

DATABASES["default"]["NAME"] = os.environ.get("TEST_DB_NAME", "test_wallet_db")  # noqa: F405
PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]
