import hashlib
import json

from django.http import HttpRequest
from ninja.throttling import AnonRateThrottle, SimpleRateThrottle


class ClientRateThrottle(AnonRateThrottle):
    """Per-address limit with its own counter.

    Ninja's AnonRateThrottle keys every instance on the same "anon" scope, so
    two routes (or a per-minute and a per-hour limit) would share one history.
    It also skips signed-in requests: use ``user_limits`` on session routes.
    """

    def __init__(self, scope: str, rate: str):
        self.scope = scope
        super().__init__(rate)


class UserRateThrottle(SimpleRateThrottle):
    """Per signed-in user limit (falls back to the client address), with its own counter."""

    def __init__(self, scope: str, rate: str):
        self.scope = scope
        super().__init__(rate)

    def get_cache_key(self, request: HttpRequest) -> str:
        user_id = getattr(getattr(request, "auth", None), "pk", None)
        ident = f"user:{user_id}" if user_id is not None else self.get_ident(request)
        return self.cache_format % {"scope": self.scope, "ident": ident}


class AccountRateThrottle(SimpleRateThrottle):
    """Per target account limit, keyed on the email in the JSON body.

    The client address can be forged through X-Forwarded-For, so address-keyed
    limits alone do not stop an attacker who rotates addresses against one
    account. This counter follows the account itself. The email is hashed so
    no address is written to the cache. Requests without an email are left to
    the other throttles and to the route's own validation.
    """

    def __init__(self, scope: str, rate: str):
        self.scope = scope
        super().__init__(rate)

    def get_cache_key(self, request: HttpRequest) -> str | None:
        try:
            body = json.loads(request.body or b"{}")
        except (ValueError, UnicodeDecodeError):
            return None
        email = body.get("email") if isinstance(body, dict) else None
        if not isinstance(email, str) or not email.strip():
            return None
        digest = hashlib.sha256(email.strip().lower().encode()).hexdigest()
        return self.cache_format % {"scope": self.scope, "ident": f"account:{digest}"}


def _scope(name: str, rate: str) -> str:
    return f"{name}_{rate.replace('/', '_per_')}"


def limits(name: str, *rates: str) -> list[ClientRateThrottle]:
    """limits("login", "10/m", "50/h") → one independent throttle per rate."""
    return [ClientRateThrottle(_scope(name, rate), rate) for rate in rates]


def user_limits(name: str, *rates: str) -> list[UserRateThrottle]:
    """user_limits("email_resend", "3/m", "10/h") → per-user throttles for session routes."""
    return [UserRateThrottle(_scope(name, rate), rate) for rate in rates]


def account_limits(name: str, *rates: str) -> list[AccountRateThrottle]:
    """account_limits("login", "10/m") → per-account throttles keyed on the body's email."""
    return [AccountRateThrottle(_scope(f"{name}_account", rate), rate) for rate in rates]
