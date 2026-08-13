"""
Base settings for the Digital Wallet & Money Transfer System.

DEVELOPED BY: MUHAMMAD SHABAN SHOUKAT
"""

import os
from datetime import timedelta
from pathlib import Path

try:
    from dotenv import load_dotenv

    load_dotenv()
except ImportError:
    pass


# ============================================================
# BASE
# ============================================================

BASE_DIR = Path(__file__).resolve().parent.parent.parent

SECRET_KEY = os.environ.get(
    "DJANGO_SECRET_KEY",
    "insecure-dev-key-change-me"
)

DEBUG = os.environ.get(
    "DJANGO_DEBUG",
    "True"
).lower() == "true"

ALLOWED_HOSTS = [
    host.strip()
    for host in os.environ.get(
        "DJANGO_ALLOWED_HOSTS",
        "localhost,127.0.0.1"
    ).split(",")
    if host.strip()
]


# ============================================================
# APPLICATIONS
# ============================================================

INSTALLED_APPS = [
    # Django
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",

    # Third-party
    "rest_framework",
    "rest_framework_simplejwt",
    "rest_framework_simplejwt.token_blacklist",
    "django_filters",
    "drf_yasg",
    "corsheaders",

    # Project apps
    "apps.users",
    "apps.wallets",
    "apps.transactions",
    "apps.administration",
    "apps.configuration",
]


# ============================================================
# MIDDLEWARE
# ============================================================

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",

    # CORS middleware should be near the top
    "corsheaders.middleware.CorsMiddleware",

    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]


# ============================================================
# URL / WSGI
# ============================================================

ROOT_URLCONF = "config.urls"

WSGI_APPLICATION = "config.wsgi.application"


# ============================================================
# TEMPLATES
# ============================================================

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.debug",
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]


# ============================================================
# DATABASE
# ============================================================

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql",

        "NAME": os.environ.get(
            "DB_NAME",
            "wallet_db"
        ),

        "USER": os.environ.get(
            "DB_USER",
            "wallet_user"
        ),

        "PASSWORD": os.environ.get(
            "DB_PASSWORD",
            "wallet_pass"
        ),

        "HOST": os.environ.get(
            "DB_HOST",
            "localhost"
        ),

        "PORT": os.environ.get(
            "DB_PORT",
            "5432"
        ),

        "ATOMIC_REQUESTS": False,
    }
}


# ============================================================
# AUTHENTICATION
# ============================================================

AUTH_USER_MODEL = "users.User"

AUTH_PASSWORD_VALIDATORS = [
    {
        "NAME": (
            "django.contrib.auth.password_validation."
            "UserAttributeSimilarityValidator"
        )
    },
    {
        "NAME": (
            "django.contrib.auth.password_validation."
            "MinimumLengthValidator"
        ),
        "OPTIONS": {
            "min_length": 8
        },
    },
    {
        "NAME": (
            "django.contrib.auth.password_validation."
            "CommonPasswordValidator"
        )
    },
    {
        "NAME": (
            "django.contrib.auth.password_validation."
            "NumericPasswordValidator"
        )
    },
]


# ============================================================
# INTERNATIONALIZATION
# ============================================================

LANGUAGE_CODE = "en-us"

TIME_ZONE = "UTC"

USE_I18N = True

USE_TZ = True


# ============================================================
# STATIC FILES
# ============================================================

STATIC_URL = "static/"

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"


# ============================================================
# DJANGO REST FRAMEWORK
# ============================================================

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": (
        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ),

    "DEFAULT_PERMISSION_CLASSES": (
        "rest_framework.permissions.IsAuthenticated",
    ),

    "DEFAULT_FILTER_BACKENDS": (
        "django_filters.rest_framework.DjangoFilterBackend",
    ),

    "DEFAULT_PAGINATION_CLASS": (
        "rest_framework.pagination.PageNumberPagination"
    ),

    "PAGE_SIZE": 20,

    "EXCEPTION_HANDLER": (
        "api.exception_handler.custom_exception_handler"
    ),

    "DEFAULT_RENDERER_CLASSES": (
        "rest_framework.renderers.JSONRenderer",
    ),
}


# ============================================================
# JWT
# ============================================================

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(
        minutes=int(
            os.environ.get(
                "JWT_ACCESS_MINUTES",
                30
            )
        )
    ),

    "REFRESH_TOKEN_LIFETIME": timedelta(
        days=int(
            os.environ.get(
                "JWT_REFRESH_DAYS",
                7
            )
        )
    ),

    "ROTATE_REFRESH_TOKENS": True,

    "BLACKLIST_AFTER_ROTATION": True,

    "AUTH_HEADER_TYPES": (
        "Bearer",
    ),

    "USER_ID_FIELD": "id",

    "USER_ID_CLAIM": "user_id",
}


# ============================================================
# CORS CONFIGURATION
# ============================================================

# Frontend development servers
CORS_ALLOWED_ORIGINS = [
    origin.strip().rstrip("/")
    for origin in os.environ.get(
        "CORS_ALLOWED_ORIGINS",
        "http://localhost:3000,"
        "http://127.0.0.1:3000"
    ).split(",")
    if origin.strip()
]

# Allow credentials such as authorization/cookies where required.
CORS_ALLOW_CREDENTIALS = True


# IMPORTANT:
# The frontend sends an Idempotency-Key when making financial
# operations such as deposit, withdrawal and transfer.
#
# Without this header being explicitly allowed, the browser can
# reject the CORS preflight request before Django receives the
# actual POST request.

from corsheaders.defaults import default_headers

CORS_ALLOW_HEADERS = list(default_headers) + [
    "idempotency-key",
]


# ============================================================
# CSRF / TRUSTED FRONTEND ORIGINS
# ============================================================

CSRF_TRUSTED_ORIGINS = [
    origin.strip().rstrip("/")
    for origin in os.environ.get(
        "CSRF_TRUSTED_ORIGINS",
        "http://localhost:3000,"
        "http://127.0.0.1:3000"
    ).split(",")
    if origin.strip()
]


# ============================================================
# SWAGGER / API DOCUMENTATION
# ============================================================

SWAGGER_USE_COMPAT_RENDERERS = False

SWAGGER_SETTINGS = {
    "SECURITY_DEFINITIONS": {
        "Bearer": {
            "type": "apiKey",
            "name": "Authorization",
            "in": "header",
        }
    },

    "USE_SESSION_AUTH": False,
}


# ============================================================
# WALLET / FINANCIAL LIMITS
# ============================================================

# Default configurable financial limits.
#
# These values are only fallbacks when no WalletConfiguration
# row exists in the database for the relevant currency.
#
# Business logic should read limits through:
#
# ConfigurationService
#        ↓
# ConfigurationRepository
#
# rather than hard-coding limits inside views/services.

DEFAULT_WALLET_LIMITS = {
    "MAX_SINGLE_DEPOSIT": os.environ.get(
        "DEFAULT_MAX_SINGLE_DEPOSIT",
        "200000"
    ),

    "MAX_SINGLE_WITHDRAWAL": os.environ.get(
        "DEFAULT_MAX_SINGLE_WITHDRAWAL",
        "50000"
    ),

    "MAX_DAILY_WITHDRAWAL": os.environ.get(
        "DEFAULT_MAX_DAILY_WITHDRAWAL",
        "100000"
    ),

    "MAX_SINGLE_TRANSFER": os.environ.get(
        "DEFAULT_MAX_SINGLE_TRANSFER",
        "100000"
    ),

    "MAX_DAILY_TRANSFER": os.environ.get(
        "DEFAULT_MAX_DAILY_TRANSFER",
        "500000"
    ),
}


# ============================================================
# APPLICATION INFORMATION
# ============================================================

APP_DEVELOPER = "MUHAMMAD SHABAN SHOUKAT"


# ============================================================
# LOGGING
# ============================================================

LOGGING = {
    "version": 1,

    "disable_existing_loggers": False,

    "handlers": {
        "console": {
            "class": "logging.StreamHandler",
        },
    },

    "root": {
        "handlers": [
            "console"
        ],

        "level": os.environ.get(
            "DJANGO_LOG_LEVEL",
            "INFO"
        ),
    },
}