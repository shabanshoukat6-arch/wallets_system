"""Shared DRF permission classes."""
from rest_framework.permissions import BasePermission


class IsAdmin(BasePermission):
    message = "Admin privileges are required for this operation."

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_admin)


class IsCustomer(BasePermission):
    message = "This operation is only available to customer accounts."

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and not request.user.is_admin)
