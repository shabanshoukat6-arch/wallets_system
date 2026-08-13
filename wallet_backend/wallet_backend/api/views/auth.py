
"""Authentication endpoints: register, login, refresh, logout."""

from django.contrib.auth import get_user_model

from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView

from drf_yasg import openapi
from drf_yasg.utils import swagger_auto_schema

from api.serializers.auth import RegisterSerializer, UserSerializer


User = get_user_model()


# ============================================================
# REGISTER
# ============================================================

class RegisterView(APIView):
    """
    Register a new user and return JWT access/refresh tokens.
    """

    permission_classes = [AllowAny]

    @swagger_auto_schema(
        request_body=RegisterSerializer,
        responses={
            201: UserSerializer,
        },
        operation_description=(
            "Register a new user using name, email and password."
        ),
    )
    def post(self, request):
        serializer = RegisterSerializer(data=request.data)

        serializer.is_valid(raise_exception=True)

        user = serializer.save()

        refresh = RefreshToken.for_user(user)

        return Response(
            {
                "success": True,
                "user": UserSerializer(user).data,
                "tokens": {
                    "access": str(refresh.access_token),
                    "refresh": str(refresh),
                },
            },
            status=status.HTTP_201_CREATED,
        )


# ============================================================
# LOGIN
# ============================================================

class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """
    Custom JWT login serializer.
    """

    username_field = User.USERNAME_FIELD

    def validate(self, attrs):
        data = super().validate(attrs)

        data["user"] = UserSerializer(self.user).data

        return data


class LoginView(TokenObtainPairView):
    """
    Login user and return JWT access/refresh tokens.
    """

    permission_classes = [AllowAny]
    serializer_class = CustomTokenObtainPairSerializer


# ============================================================
# LOGOUT
# ============================================================

class LogoutView(APIView):
    """
    Logout user by blacklisting the refresh token.
    """

    permission_classes = [IsAuthenticated]

    @swagger_auto_schema(
        request_body=openapi.Schema(
            type=openapi.TYPE_OBJECT,
            required=["refresh"],
            properties={
                "refresh": openapi.Schema(
                    type=openapi.TYPE_STRING,
                    description="JWT refresh token",
                ),
            },
        ),
        responses={
            205: openapi.Response(
                description="Logged out successfully."
            ),
            400: openapi.Response(
                description="Invalid or missing refresh token."
            ),
        },
        operation_description=(
            "Logout by blacklisting the supplied refresh token."
        ),
    )
    def post(self, request):
        refresh_token = request.data.get("refresh")

        if not refresh_token:
            return Response(
                {
                    "success": False,
                    "error": {
                        "code": "MISSING_REFRESH_TOKEN",
                        "message": (
                            "A refresh token is required to logout."
                        ),
                    },
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            token = RefreshToken(refresh_token)
            token.blacklist()

        except TokenError:
            return Response(
                {
                    "success": False,
                    "error": {
                        "code": "INVALID_TOKEN",
                        "message": (
                            "Invalid or expired refresh token."
                        ),
                    },
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            {
                "success": True,
                "message": "Logged out successfully.",
            },
            status=status.HTTP_205_RESET_CONTENT,
        )


# ============================================================
# CURRENT USER / ME
# ============================================================

class MeView(APIView):
    """
    Return the currently authenticated user's information.
    """

    permission_classes = [IsAuthenticated]

    @swagger_auto_schema(
        responses={
            200: UserSerializer,
        },
        operation_description=(
            "Return the currently authenticated user."
        ),
    )
    def get(self, request):
        return Response(
            {
                "success": True,
                "user": UserSerializer(request.user).data,
            },
            status=status.HTTP_200_OK,
        )

