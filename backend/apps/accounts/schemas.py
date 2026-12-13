from datetime import datetime
from uuid import UUID

from ninja import Schema


class RegisterIn(Schema):
    email: str
    password: str
    full_name: str
    business_name: str
    business_type: str = ""
    phone: str = ""
    lang: str = "fr"


class LoginIn(Schema):
    email: str
    password: str


class UserOut(Schema):
    id: int
    email: str
    full_name: str
    email_verified: bool


class MerchantOut(Schema):
    id: UUID
    name: str
    business_type: str
    phone: str
    status: str
    role: str
    created_at: datetime


class AuthDataOut(Schema):
    user: UserOut
    merchants: list[MerchantOut]


class AuthResponse(Schema):
    data: AuthDataOut


class CSRFResponse(Schema):
    data: dict[str, str]


class PasswordResetIn(Schema):
    email: str
    lang: str = "fr"


class PasswordResetConfirmIn(Schema):
    uid: str
    token: str
    password: str


class AcceptedOut(Schema):
    data: dict[str, bool]


class EmailVerifyIn(Schema):
    token: str
