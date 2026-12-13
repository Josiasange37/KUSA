from django.contrib import admin

from apps.applications.models import APIKey, Application


@admin.register(Application)
class ApplicationAdmin(admin.ModelAdmin):
    list_display = ("name", "merchant", "platform", "status", "created_at")
    list_filter = ("platform", "status")
    search_fields = ("name", "merchant__name")
    readonly_fields = ("id", "created_at", "updated_at")


@admin.register(APIKey)
class APIKeyAdmin(admin.ModelAdmin):
    list_display = ("key_prefix", "application", "environment", "last_used_at", "revoked_at", "created_at")
    list_filter = ("environment", "revoked_at")
    search_fields = ("key_prefix", "application__name", "application__merchant__name")
    readonly_fields = ("id", "key_prefix", "secret_hash", "created_at", "last_used_at")
