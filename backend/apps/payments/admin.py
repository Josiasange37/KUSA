from django.contrib import admin

from apps.payments.models import EventOutbox, IdempotencyKey, Payment, PaymentEvent, PaymentLink, Payout


@admin.register(PaymentLink)
class PaymentLinkAdmin(admin.ModelAdmin):
    list_display = ("label", "application", "amount_xaf", "status", "created_at")
    list_filter = ("status", "currency")
    search_fields = ("label", "public_id", "application__name")
    readonly_fields = ("id", "public_id", "created_at", "updated_at")


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ("reference", "application", "amount_xaf", "channel", "status", "created_at")
    list_filter = ("status", "channel", "source")
    search_fields = ("reference", "provider_reference", "application__name")
    readonly_fields = ("id", "created_at", "updated_at")


@admin.register(PaymentEvent)
class PaymentEventAdmin(admin.ModelAdmin):
    list_display = ("event_type", "application", "payment", "occurred_at")
    list_filter = ("event_type",)
    readonly_fields = [field.name for field in PaymentEvent._meta.fields]

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False


@admin.register(EventOutbox)
class EventOutboxAdmin(admin.ModelAdmin):
    list_display = ("event_type", "application", "attempts", "available_at", "processed_at")
    list_filter = ("event_type", "processed_at")
    readonly_fields = [field.name for field in EventOutbox._meta.fields]

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False


@admin.register(IdempotencyKey)
class IdempotencyKeyAdmin(admin.ModelAdmin):
    list_display = ("application", "key", "payment", "created_at", "expires_at")
    readonly_fields = [field.name for field in IdempotencyKey._meta.fields]

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False


@admin.register(Payout)
class PayoutAdmin(admin.ModelAdmin):
    list_display = ("application", "net_amount_xaf", "fee_amount_xaf", "status", "scheduled_at", "paid_at", "created_at")
    list_filter = ("status",)
    search_fields = ("application__name", "destination_masked")
    readonly_fields = ("id", "created_at", "updated_at")
    autocomplete_fields = ["application"]
