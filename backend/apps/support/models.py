import uuid

from django.db import models


class ContactRequest(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=120)
    company = models.CharField(max_length=120, blank=True, default="")
    business_type = models.CharField(max_length=60, blank=True, default="")
    email = models.EmailField(max_length=254)
    phone = models.CharField(max_length=40, blank=True, default="")
    subject = models.CharField(max_length=80)
    message = models.TextField(max_length=4000)
    language = models.CharField(max_length=2, default="fr")
    notified_at = models.DateTimeField(null=True, blank=True)
    handled_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "id"]
        indexes = [models.Index(fields=["handled_at", "created_at"], name="contact_open_created_idx")]

    def __str__(self) -> str:
        return f"{self.subject} · {self.name}"
