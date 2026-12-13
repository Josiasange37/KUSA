from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import validate_email
from django.db import transaction
from django.http import HttpRequest
from ninja import Router

from apps.accounts.api import require_json
from apps.support.models import ContactRequest
from apps.support.schemas import ContactIn, ContactResponse
from apps.support.tasks import notify_contact_request
from config.errors import APIError
from config.throttling import limits

router = Router(auth=None, tags=["support"])

LIMITS = {"name": (2, 120), "company": (0, 120), "business_type": (0, 60), "phone": (0, 40), "subject": (2, 80), "message": (10, 4000)}


@router.post("", response={201: ContactResponse}, throttle=limits("contact", "5/m", "30/h"))
def create_contact_request(request: HttpRequest, payload: ContactIn):
    """Store a request from the site's contact form, then notify the team by email."""
    require_json(request)
    data = {field: " ".join(getattr(payload, field).split()) for field in ("name", "company", "business_type", "phone", "subject")}
    data["message"] = payload.message.strip()
    data["email"] = payload.email.strip().lower()
    details = [
        {"field": field, "message": f"Must contain {low} to {high} characters."}
        for field, (low, high) in LIMITS.items()
        if not low <= len(data[field]) <= high
    ]
    try:
        validate_email(data["email"])
    except DjangoValidationError:
        details.append({"field": "email", "message": "Enter a valid email address."})
    if details:
        raise APIError(422, "validation_error", "Check the contact form fields.", details)

    contact = ContactRequest.objects.create(**data, language=payload.language if payload.language in {"fr", "en"} else "fr")
    transaction.on_commit(lambda: notify_contact_request.delay(str(contact.pk)))
    return 201, {"data": {"id": contact.pk, "created_at": contact.created_at}}
