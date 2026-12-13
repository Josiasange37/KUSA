from django.contrib import admin

from apps.accounts.models import EmailVerification, Merchant, MerchantMember


class MerchantMemberInline(admin.TabularInline):
    model = MerchantMember
    extra = 0
    autocomplete_fields = ["user"]


@admin.register(Merchant)
class MerchantAdmin(admin.ModelAdmin):
    list_display = ("name", "business_type", "status", "created_at")
    list_filter = ("status", "business_type")
    search_fields = ("name", "phone")
    inlines = [MerchantMemberInline]


@admin.register(MerchantMember)
class MerchantMemberAdmin(admin.ModelAdmin):
    list_display = ("user", "merchant", "role", "is_active", "created_at")
    list_filter = ("role", "is_active")
    search_fields = ("user__email", "merchant__name")


@admin.register(EmailVerification)
class EmailVerificationAdmin(admin.ModelAdmin):
    list_display = ("email", "user", "lang", "verified_at", "created_at")
    list_filter = ("lang", ("verified_at", admin.EmptyFieldListFilter))
    search_fields = ("email", "user__email")
    readonly_fields = ("created_at", "updated_at")
    autocomplete_fields = ["user"]
