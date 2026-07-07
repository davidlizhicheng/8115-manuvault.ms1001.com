import uuid
from datetime import datetime

from pydantic import BaseModel, EmailStr

from app.models import DocumentFormat, PublishVisibility


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserCreate(BaseModel):
    email: EmailStr
    display_name: str
    password: str


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserRead(BaseModel):
    id: uuid.UUID
    email: EmailStr
    display_name: str

    model_config = {"from_attributes": True}


class ProjectCreate(BaseModel):
    name: str
    description: str = ""


class ProjectUpdate(BaseModel):
    name: str | None = None
    description: str | None = None


class ProjectRead(BaseModel):
    id: uuid.UUID
    name: str
    description: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class DocumentCreate(BaseModel):
    title: str
    parent_id: uuid.UUID | None = None
    format: DocumentFormat = DocumentFormat.markdown
    content: str = ""
    tags: list[str] = []


class DocumentUpdate(BaseModel):
    title: str | None = None
    parent_id: uuid.UUID | None = None
    format: DocumentFormat | None = None
    content: str | None = None
    tags: list[str] | None = None


class DocumentRead(BaseModel):
    id: uuid.UUID
    project_id: uuid.UUID
    parent_id: uuid.UUID | None
    title: str
    slug: str
    format: DocumentFormat
    content: str
    tags: list[str]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class DocumentDetail(DocumentRead):
    backlinks: list[dict]
    outbound_links: list[dict]


class ExportResponse(BaseModel):
    artifact_id: uuid.UUID
    kind: str
    download_url: str
    byte_size: int


class LatexCompileRequest(BaseModel):
    document_id: uuid.UUID | None = None
    source: str


class PublishRequest(BaseModel):
    visibility: PublishVisibility = PublishVisibility.link
    slug: str | None = None
    password: str | None = None


class PublishRead(BaseModel):
    id: uuid.UUID
    slug: str
    visibility: PublishVisibility
    snapshot_title: str
    snapshot_html: str

    model_config = {"from_attributes": True}

