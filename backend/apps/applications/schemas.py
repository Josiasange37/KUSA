from datetime import datetime
from typing import Literal
from uuid import UUID

from ninja import Schema


class CreateApplicationIn(Schema):
    name: str
    description: str = ""
    platform: Literal["website", "mobile", "pos", "other"] = "website"
    merchant_id: UUID | None = None


class APIKeyMetadataOut(Schema):
    id: UUID
    label: str
    environment: str
    key_prefix: str
    scopes: list[str]
    last_used_at: datetime | None
    expires_at: datetime | None
    revoked_at: datetime | None
    created_at: datetime


class ApplicationOut(Schema):
    id: UUID
    merchant_id: UUID
    name: str
    description: str
    platform: str
    status: str
    created_at: datetime
    api_keys: list[APIKeyMetadataOut]


class ApplicationListOut(Schema):
    data: list[ApplicationOut]


class IssuedAPIKeyOut(APIKeyMetadataOut):
    secret: str


class CreatedApplicationDataOut(Schema):
    application: ApplicationOut
    api_key: IssuedAPIKeyOut


class CreatedApplicationOut(Schema):
    data: CreatedApplicationDataOut


class IssuedAPIKeyResponse(Schema):
    data: IssuedAPIKeyOut


class RevokedAPIKeyOut(Schema):
    data: dict[str, str]
