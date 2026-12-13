from smtplib import SMTPException

from celery import shared_task
from django.conf import settings
from django.core.mail import EmailMessage
from django.utils import timezone

from apps.support.models import ContactRequest


@shared_task(autoretry_for=(SMTPException, OSError), retry_backoff=True, retry_kwargs={"max_retries": 5})
def notify_contact_request(contact_id: str) -> None:
    contact = ContactRequest.objects.filter(pk=contact_id, notified_at__isnull=True).first()
    if contact is None:
        return
    rows = [
        ("Nom", contact.name),
        ("Entreprise", contact.company or "—"),
        ("Activité", contact.business_type or "—"),
        ("Email", contact.email),
        ("Téléphone", contact.phone or "—"),
        ("Objet", contact.subject),
        ("Langue", contact.language),
    ]
    body = "\n".join(f"{label} : {value}" for label, value in rows) + f"\n\n{contact.message}"
    EmailMessage(
        subject=f"[Site KUSA] {contact.subject} — {contact.company or contact.name}",
        body=body,
        to=[settings.CONTACT_NOTIFY_EMAIL],
        reply_to=[contact.email],
    ).send()
    ContactRequest.objects.filter(pk=contact.pk).update(notified_at=timezone.now())
