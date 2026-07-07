import re
import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import Document, DocumentLink, DocumentVersion, Project, User
from app.schemas import DocumentCreate, DocumentDetail, DocumentRead, DocumentUpdate
from app.services.auth import get_current_user
from app.services.links import extract_tags, graph_for_project, refresh_document_links

router = APIRouter()


def slugify(value: str) -> str:
    slug = re.sub(r"[^a-zA-Z0-9\u4e00-\u9fff]+", "-", value.strip()).strip("-").lower()
    return slug or f"doc-{uuid.uuid4().hex[:8]}"


def require_project(db: Session, project_id: uuid.UUID, user: User) -> Project:
    project = db.scalar(select(Project).where(Project.id == project_id, Project.owner_id == user.id))
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


def require_document(db: Session, document_id: uuid.UUID, user: User) -> Document:
    document = db.scalar(select(Document).where(Document.id == document_id, Document.owner_id == user.id))
    if document is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return document


@router.get("/projects/{project_id}/documents", response_model=list[DocumentRead])
def list_documents(
    project_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[Document]:
    require_project(db, project_id, user)
    return list(db.scalars(select(Document).where(Document.project_id == project_id).order_by(Document.title.asc())))


@router.post("/projects/{project_id}/documents", response_model=DocumentRead)
def create_document(
    project_id: uuid.UUID,
    payload: DocumentCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Document:
    require_project(db, project_id, user)
    document = Document(
        project_id=project_id,
        owner_id=user.id,
        parent_id=payload.parent_id,
        title=payload.title,
        slug=slugify(payload.title),
        format=payload.format,
        content=payload.content,
        tags=sorted(set(payload.tags + extract_tags(payload.content))),
    )
    db.add(document)
    db.flush()
    refresh_document_links(db, document)
    db.commit()
    db.refresh(document)
    return document


@router.get("/documents/{document_id}", response_model=DocumentDetail)
def get_document(
    document_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DocumentDetail:
    document = require_document(db, document_id, user)
    backlinks = db.scalars(select(DocumentLink).where(DocumentLink.target_document_id == document.id)).all()
    outbound = db.scalars(select(DocumentLink).where(DocumentLink.source_document_id == document.id)).all()
    return DocumentDetail(
        id=document.id,
        project_id=document.project_id,
        parent_id=document.parent_id,
        title=document.title,
        slug=document.slug,
        format=document.format,
        content=document.content,
        tags=document.tags,
        created_at=document.created_at,
        updated_at=document.updated_at,
        backlinks=[
            {"source_document_id": link.source_document_id, "target_title": link.target_title}
            for link in backlinks
        ],
        outbound_links=[
            {"target_document_id": link.target_document_id, "target_title": link.target_title}
            for link in outbound
        ],
    )


@router.patch("/documents/{document_id}", response_model=DocumentRead)
def update_document(
    document_id: uuid.UUID,
    payload: DocumentUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Document:
    document = require_document(db, document_id, user)
    db.add(
        DocumentVersion(
            document_id=document.id,
            author_id=user.id,
            content=document.content,
            format=document.format,
            message="autosave before update",
        )
    )
    if payload.title is not None:
        document.title = payload.title
        document.slug = slugify(payload.title)
    if payload.parent_id is not None:
        document.parent_id = payload.parent_id
    if payload.format is not None:
        document.format = payload.format
    if payload.content is not None:
        document.content = payload.content
    if payload.tags is not None:
        document.tags = sorted(set(payload.tags + extract_tags(document.content)))
    else:
        document.tags = sorted(set(document.tags + extract_tags(document.content)))
    refresh_document_links(db, document)
    db.commit()
    db.refresh(document)
    return document


@router.delete("/documents/{document_id}")
def delete_document(
    document_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, bool]:
    document = require_document(db, document_id, user)
    db.delete(document)
    db.commit()
    return {"ok": True}


@router.get("/documents/{document_id}/graph")
def get_graph(
    document_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    document = require_document(db, document_id, user)
    return graph_for_project(db, document.project_id)


