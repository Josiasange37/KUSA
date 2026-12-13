from django.contrib import admin

from apps.support.models import ContactRequest


@admin.register(ContactRequest)
class ContactRequestAdmin(admin.ModelAdmin):
    list_display = ("created_at", "name", "company", "email", "subject", "notified_at", "handled_at")
    list_filter = ("subject", "language", "handled_at")
    search_fields = ("name", "company", "email", "message")
    readonly_fields = ("id", "created_at", "notified_at")
