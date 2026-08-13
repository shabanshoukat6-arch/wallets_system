"""Data-access abstraction for User records."""
from apps.users.models import User


class UserRepository:
    def get_by_id(self, user_id):
        return User.objects.filter(id=user_id).first()

    def get_by_email(self, email):
        return User.objects.filter(email__iexact=email).first()

    def create_user(self, *, email, name, password, role=User.Role.CUSTOMER):
        return User.objects.create_user(email=email, name=name, password=password, role=role)

    def list_users(self, **filters):
        return User.objects.filter(**filters).order_by("-created_at")
