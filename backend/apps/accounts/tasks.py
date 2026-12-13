import logging
from smtplib import SMTPException
from urllib.parse import urlencode

from celery import shared_task
from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.core.management import call_command
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode

from apps.accounts.verification import clean_lang, is_email_verified, make_token

logger = logging.getLogger(__name__)

RESET_EMAIL = {
    "fr": (
        "Choisir un nouveau mot de passe KUSA",
        "Bonjour,\n\nPour choisir un nouveau mot de passe pour votre compte KUSA, ouvrez ce lien :\n\n{link}\n\n"
        "Il reste valable 2 heures. Si vous n'avez rien demandé, ignorez cet email : votre mot de passe ne change pas.\n\nL'équipe KUSA",
    ),
    "en": (
        "Choose a new KUSA password",
        "Hello,\n\nTo choose a new password for your KUSA account, open this link:\n\n{link}\n\n"
        "It stays valid for 2 hours. If you did not ask for this, ignore this email: your password does not change.\n\nThe KUSA team",
    ),
}


@shared_task(autoretry_for=(SMTPException, OSError), retry_backoff=True, retry_kwargs={"max_retries": 5})
def send_password_reset_email(user_id: int, lang: str = "fr") -> None:
    user = get_user_model().objects.filter(pk=user_id, is_active=True).first()
    if user is None or not user.has_usable_password():
        return
    query = urlencode({
        "oubli": "2",
        "uid": urlsafe_base64_encode(force_bytes(user.pk)),
        "token": default_token_generator.make_token(user),
    })
    subject, body = RESET_EMAIL.get(lang, RESET_EMAIL["fr"])
    send_mail(subject, body.format(link=f"{settings.FRONTEND_URL}/connexion?{query}"), None, [user.email])
    logger.info("Password reset email sent", extra={"user_id": user.pk})


VERIFY_EMAIL = {
    "fr": (
        "Confirmez votre adresse email KUSA",
        "Bonjour {name},\n\nBienvenue sur KUSA. Pour confirmer que cette adresse est bien la vôtre, ouvrez ce lien :\n\n{link}\n\n"
        "Il reste valable 3 jours. Si vous n'avez pas créé de compte KUSA, ignorez cet email.\n\nL'équipe KUSA",
    ),
    "en": (
        "Confirm your KUSA email address",
        "Hello {name},\n\nWelcome to KUSA. To confirm this address is yours, open this link:\n\n{link}\n\n"
        "It stays valid for 3 days. If you did not create a KUSA account, ignore this email.\n\nThe KUSA team",
    ),
}


@shared_task(autoretry_for=(SMTPException, OSError), retry_backoff=True, retry_kwargs={"max_retries": 5})
def send_verification_email(user_id: int, lang: str = "fr") -> None:
    user = get_user_model().objects.filter(pk=user_id, is_active=True).first()
    if user is None or not user.email or is_email_verified(user):
        return
    query = urlencode({"token": make_token(user)})
    subject, body = VERIFY_EMAIL[clean_lang(lang)]
    name = user.first_name.split(" ")[0] if user.first_name else ""
    text = body.format(name=name, link=f"{settings.FRONTEND_URL}/verifier-email?{query}").replace(" ,\n", ",\n")
    send_mail(subject, text, None, [user.email])
    logger.info("Verification email sent", extra={"user_id": user.pk})


@shared_task
def clear_expired_sessions() -> None:
    call_command("clearsessions")
