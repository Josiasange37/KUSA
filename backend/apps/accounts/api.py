from django.conf import settings
from django.contrib.auth import authenticate, get_user_model, login, logout
from django.contrib.auth.tokens import default_token_generator
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import validate_email
from django.db import IntegrityError, transaction
from django.http import HttpRequest
from django.middleware.csrf import get_token
from django.utils.encoding import force_str
from django.utils.http import urlsafe_base64_decode
from ninja import Router
from ninja.security import django_auth

from apps.accounts.models import EmailVerification, Merchant, MerchantMember
from apps.accounts.schemas import (
    AcceptedOut,
    AuthResponse,
    CSRFResponse,
    EmailVerifyIn,
    LoginIn,
    PasswordResetConfirmIn,
    PasswordResetIn,
    RegisterIn,
)
from apps.accounts.tasks import send_password_reset_email, send_verification_email
from apps.accounts.verification import clean_lang, is_email_verified, mark_verified, user_for_token
from config.errors import APIError
from config.throttling import account_limits, limits, user_limits

router = Router(tags=["auth"])
User = get_user_model()

# Per client address, counted in the shared cache (Redis when configured).
# Sign-in and reset are also limited per target account: the address comes from
# X-Forwarded-For and can be forged, the account cannot.
SIGN_IN_THROTTLE = limits("login", "10/m", "50/h") + account_limits("login", "10/m", "30/h")
SIGN_UP_THROTTLE = limits("register", "5/m", "20/h")
RESET_THROTTLE = limits("password_reset", "5/m", "20/h") + account_limits("password_reset", "5/m", "20/h")
VERIFY_THROTTLE = limits("email_verify", "10/m", "50/h")
# Per signed-in user: the resend route is session-only.
RESEND_THROTTLE = user_limits("email_resend", "3/m", "10/h")


def auth_payload(user):
    memberships = MerchantMember.objects.filter(user=user, is_active=True).select_related("merchant").order_by("created_at", "id")
    return {
        "data": {
            "user": {
                "id": user.pk,
                "email": user.email,
                "full_name": user.get_full_name() or user.email,
                "email_verified": is_email_verified(user),
            },
            "merchants": [
                {
                    "id": membership.merchant_id,
                    "name": membership.merchant.name,
                    "business_type": membership.merchant.business_type,
                    "phone": membership.merchant.phone,
                    "status": membership.merchant.status,
                    "role": membership.role,
                    "created_at": membership.merchant.created_at,
                }
                for membership in memberships
            ],
        }
    }


def require_json(request: HttpRequest) -> None:
    if request.content_type != "application/json":
        raise APIError(415, "unsupported_media_type", "Send this request as application/json.")
    origin = request.headers.get("Origin")
    same_origin = origin and origin.rstrip("/") in {f"https://{request.get_host()}", f"http://{request.get_host()}"}
    configured_origin = origin and origin.rstrip("/") in settings.CORS_ALLOWED_ORIGINS
    if origin and not same_origin and not configured_origin:
        raise APIError(403, "forbidden", "Cross-origin authentication requests are not allowed.")


@router.get("/csrf", auth=None, response=CSRFResponse)
def csrf_token(request: HttpRequest):
    return {"data": {"token": get_token(request)}}


@router.post("/register", auth=None, response={201: AuthResponse}, throttle=SIGN_UP_THROTTLE)
def register(request: HttpRequest, payload: RegisterIn):
    require_json(request)
    email = payload.email.strip().lower()
    if len(email) > 150:
        raise APIError(422, "validation_error", "Email must contain at most 150 characters.", [{"field": "email", "message": "Use an email address no longer than 150 characters."}])
    full_name = " ".join(payload.full_name.split())
    business_name = " ".join(payload.business_name.split())
    if len(full_name) < 2 or len(full_name) > 150:
        raise APIError(422, "validation_error", "Full name must contain 2 to 150 characters.", [{"field": "full_name", "message": "Enter a valid full name."}])
    if len(business_name) < 2 or len(business_name) > 120:
        raise APIError(422, "validation_error", "Business name must contain 2 to 120 characters.", [{"field": "business_name", "message": "Enter a valid business name."}])
    if len(payload.business_type) > 60 or len(payload.phone) > 40:
        raise APIError(422, "validation_error", "Business details are too long.")
    try:
        validate_email(email)
    except DjangoValidationError:
        raise APIError(422, "validation_error", "Enter a valid email address.", [{"field": "email", "message": "Enter a valid email address."}])

    user = User(username=email, email=email, first_name=full_name)
    try:
        validate_password(payload.password, user=user)
    except DjangoValidationError as exc:
        raise APIError(422, "validation_error", "Choose a stronger password.", [{"field": "password", "message": message} for message in exc.messages])

    try:
        with transaction.atomic():
            user = User.objects.create_user(username=email, email=email, password=payload.password, first_name=full_name)
            merchant = Merchant.objects.create(
                name=business_name,
                business_type=payload.business_type.strip(),
                phone=payload.phone.strip(),
            )
            MerchantMember.objects.create(merchant=merchant, user=user, role=MerchantMember.Role.OWNER)
            lang = clean_lang(payload.lang)
            EmailVerification.objects.create(user=user, email=email, lang=lang)
            user_id = user.pk
            transaction.on_commit(lambda: send_verification_email.delay(user_id, lang))
    except IntegrityError:
        raise APIError(409, "email_already_registered", "An account with this email already exists.")

    login(request, user, backend="django.contrib.auth.backends.ModelBackend")
    return 201, auth_payload(user)


@router.post("/login", auth=None, response=AuthResponse, throttle=SIGN_IN_THROTTLE)
def sign_in(request: HttpRequest, payload: LoginIn):
    require_json(request)
    email = payload.email.strip().lower()
    user = authenticate(request, username=email, password=payload.password)
    if user is None:
        raise APIError(401, "invalid_credentials", "Email or password is incorrect.")
    login(request, user, backend="django.contrib.auth.backends.ModelBackend")
    return auth_payload(user)


@router.post("/logout", auth=django_auth)
def sign_out(request: HttpRequest):
    logout(request)
    return {"data": {"signed_out": True}}


@router.get("/me", auth=django_auth, response=AuthResponse)
def current_user(request: HttpRequest):
    return auth_payload(request.auth)


@router.post("/password-reset", auth=None, response={202: AcceptedOut}, throttle=RESET_THROTTLE)
def request_password_reset(request: HttpRequest, payload: PasswordResetIn):
    """Queue a reset email. The answer is the same whether or not the address has an account."""
    require_json(request)
    email = payload.email.strip().lower()
    user = User.objects.filter(email__iexact=email, is_active=True).only("pk").first() if email else None
    if user is not None:
        lang = payload.lang if payload.lang in {"fr", "en"} else "fr"
        transaction.on_commit(lambda: send_password_reset_email.delay(user.pk, lang))
    return 202, {"data": {"accepted": True}}


@router.post("/password-reset/confirm", auth=None, response=AcceptedOut, throttle=RESET_THROTTLE)
def confirm_password_reset(request: HttpRequest, payload: PasswordResetConfirmIn):
    require_json(request)
    try:
        user = User.objects.get(pk=force_str(urlsafe_base64_decode(payload.uid)), is_active=True)
    except (TypeError, ValueError, OverflowError, User.DoesNotExist):
        user = None
    if user is None or not default_token_generator.check_token(user, payload.token):
        raise APIError(400, "invalid_reset_link", "This reset link is invalid or has expired.")
    try:
        validate_password(payload.password, user=user)
    except DjangoValidationError as exc:
        raise APIError(422, "validation_error", "Choose a stronger password.", [{"field": "password", "message": message} for message in exc.messages])
    user.set_password(payload.password)
    user.save(update_fields=["password"])
    return {"data": {"reset": True}}


@router.post("/email/verify", auth=None, response=AcceptedOut, throttle=VERIFY_THROTTLE)
def verify_email(request: HttpRequest, payload: EmailVerifyIn):
    """Confirm the address from the emailed link. Repeating it with a valid link is harmless."""
    require_json(request)
    user = user_for_token(payload.token.strip())
    if user is None:
        raise APIError(400, "invalid_verification_link", "This verification link is invalid or has expired.")
    mark_verified(user)
    return {"data": {"verified": True}}


@router.post("/email/resend", auth=django_auth, response=AcceptedOut, throttle=RESEND_THROTTLE)
def resend_verification_email(request: HttpRequest):
    """Send a fresh verification link to the signed-in user. Nothing is sent once the address is verified."""
    user = request.auth
    if is_email_verified(user):
        return {"data": {"sent": False, "already_verified": True}}
    record, _ = EmailVerification.objects.get_or_create(user=user, defaults={"email": user.email})
    lang = clean_lang(record.lang)
    user_id = user.pk
    transaction.on_commit(lambda: send_verification_email.delay(user_id, lang))
    return {"data": {"sent": True, "already_verified": False}}
