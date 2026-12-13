from uuid import UUID

from django.db import IntegrityError, transaction
from django.http import HttpRequest
from django.utils import timezone
from ninja import Router
from ninja.security import django_auth

from apps.accounts.models import MerchantMember
from apps.accounts.services import get_membership
from apps.applications.models import APIKey, Application
from apps.applications.schemas import (
    ApplicationListOut,
    CreateApplicationIn,
    CreatedApplicationOut,
    IssuedAPIKeyResponse,
    RevokedAPIKeyOut,
)
from apps.applications.services import issue_api_key
from config.errors import APIError

router = Router(tags=["applications"])


def key_metadata(key: APIKey, *, secret: str | None = None) -> dict:
    data = {
        "id": key.id,
        "label": key.label,
        "environment": key.environment,
        "key_prefix": key.key_prefix,
        "scopes": key.scopes,
        "last_used_at": key.last_used_at,
        "expires_at": key.expires_at,
        "revoked_at": key.revoked_at,
        "created_at": key.created_at,
    }
    if secret is not None:
        data["secret"] = secret
    return data


def application_data(application: Application) -> dict:
    return {
        "id": application.id,
        "merchant_id": application.merchant_id,
        "name": application.name,
        "description": application.description,
        "platform": application.platform,
        "status": application.status,
        "created_at": application.created_at,
        "api_keys": [key_metadata(key) for key in application.api_keys.all()],
    }


def application_for_manager(user, application_id: UUID) -> Application:
    membership = get_membership(user, can_manage=True)
    if membership is None:
        raise APIError(403, "forbidden", "Your merchant role cannot manage applications.")
    application = (
        Application.objects.filter(
            pk=application_id,
            status=Application.Status.ACTIVE,
            merchant_id__in=MerchantMember.objects.filter(
                user=user,
                is_active=True,
                role__in=("owner", "admin", "developer"),
            ).values("merchant_id"),
        )
        .first()
    )
    if application is None:
        raise APIError(404, "not_found", "Application not found.")
    return application


@router.get("", auth=django_auth, response=ApplicationListOut)
def list_applications(request: HttpRequest):
    merchant_ids = MerchantMember.objects.filter(user=request.auth, is_active=True).values("merchant_id")
    applications = (
        Application.objects.filter(merchant_id__in=merchant_ids)
        .prefetch_related("api_keys")
        .order_by("created_at", "id")[:100]
    )
    return {"data": [application_data(application) for application in applications]}


@router.post("", auth=django_auth, response={201: CreatedApplicationOut})
def create_application(request: HttpRequest, payload: CreateApplicationIn):
    name = " ".join(payload.name.split())
    description = payload.description.strip()
    if len(name) < 2 or len(name) > 80:
        raise APIError(422, "validation_error", "Application name must contain 2 to 80 characters.", [{"field": "name", "message": "Enter a valid application name."}])
    if len(description) > 240:
        raise APIError(422, "validation_error", "Description must be at most 240 characters.", [{"field": "description", "message": "Shorten the description."}])

    membership = get_membership(request.auth, payload.merchant_id, can_manage=True)
    if membership is None:
        raise APIError(403, "forbidden", "You do not have permission to create an application for this merchant.")

    try:
        with transaction.atomic():
            application = Application.objects.create(
                merchant=membership.merchant,
                name=name,
                description=description,
                platform=payload.platform,
                created_by=request.auth,
            )
            api_key, secret = issue_api_key(application, request.auth)
    except IntegrityError:
        raise APIError(409, "application_name_conflict", "An application with this name already exists for the merchant.")

    response_data = {
        "id": application.id,
        "merchant_id": application.merchant_id,
        "name": application.name,
        "description": application.description,
        "platform": application.platform,
        "status": application.status,
        "created_at": application.created_at,
        "api_keys": [key_metadata(api_key)],
    }
    return 201, {
        "data": {
            "application": response_data,
            "api_key": key_metadata(api_key, secret=secret),
        }
    }


@router.post("/{application_id}/api-keys/rotate", auth=django_auth, response=IssuedAPIKeyResponse)
def rotate_api_key(request: HttpRequest, application_id: UUID):
    with transaction.atomic():
        application_for_manager(request.auth, application_id)
        application = Application.objects.select_for_update().get(pk=application_id)
        APIKey.objects.filter(
            application=application,
            environment=APIKey.Environment.TEST,
            revoked_at__isnull=True,
        ).update(revoked_at=timezone.now())
        key, secret = issue_api_key(application, request.auth)
    return {"data": key_metadata(key, secret=secret)}


@router.delete("/{application_id}/api-keys/{key_id}", auth=django_auth, response={204: None})
def revoke_api_key(request: HttpRequest, application_id: UUID, key_id: UUID):
    application = application_for_manager(request.auth, application_id)
    updated = APIKey.objects.filter(
        pk=key_id,
        application=application,
        revoked_at__isnull=True,
    ).update(revoked_at=timezone.now())
    if not updated:
        raise APIError(404, "not_found", "Active API key not found in this application.")
    return 204, None
