from apps.accounts.models import MerchantMember

MANAGER_ROLES = (MerchantMember.Role.OWNER, MerchantMember.Role.ADMIN, MerchantMember.Role.DEVELOPER)


def get_membership(user, merchant_id=None, *, can_manage=False):
    memberships = MerchantMember.objects.filter(user=user, is_active=True).select_related("merchant")
    if merchant_id is not None:
        memberships = memberships.filter(merchant_id=merchant_id)
    if can_manage:
        memberships = memberships.filter(role__in=MANAGER_ROLES)
    return memberships.order_by("created_at", "id").first()
