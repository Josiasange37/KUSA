from datetime import datetime
from uuid import UUID

from ninja import Schema


class ContactIn(Schema):
    name: str
    email: str
    subject: str
    message: str
    company: str = ""
    business_type: str = ""
    phone: str = ""
    language: str = "fr"


class ContactOut(Schema):
    id: UUID
    created_at: datetime


class ContactResponse(Schema):
    data: ContactOut
