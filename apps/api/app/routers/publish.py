import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import PublishedPage, PublishVisibility, User
from app.routers.documents import require_document, slugify
from app.schemas import PublishRead, PublishRequest
from app.services.auth import get_current_user, hash_password, verify_password

router = APIRouter()


def markdown_to_basic_html(content: str) -> str:
    html = content.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    lines = []
    for line in html.splitlines():
        if line.startswith("# "):
            lines.append(f"<h1>{line[2:]}</h1>")
        elif line.startswith("## "):
            lines.append(f"<h2>{line[3:]}</h2>")
        elif line.strip():
            lines.append(f"<p>{line}</p>")
    return "\n".join(lines)


@router.post("/documents/{document_id}/publish", response_model=PublishRead)
def publish_document(
    document_id: uuid.UUID,
    payload: PublishRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PublishedPage:
    document = require_document(db, document_id, user)
    slug = payload.slug or f"{slugify(document.title)}-{document.id.hex[:8]}"
    page = db.scalar(select(PublishedPage).where(PublishedPage.slug == slug))
    password_hash = (
        hash_password(payload.password)
        if payload.visibility == PublishVisibility.password and payload.password
        else None
    )
    html = document.content if document.format.value == "html" else markdown_to_basic_html(document.content)
    if page is None:
        page = PublishedPage(
            document_id=document.id,
            owner_id=user.id,
            slug=slug,
            visibility=payload.visibility,
            password_hash=password_hash,
            snapshot_title=document.title,
            snapshot_html=html,
        )
        db.add(page)
    elif page.owner_id != user.id:
        raise HTTPException(status_code=409, detail="Publish slug is already taken")
    else:
        page.visibility = payload.visibility
        page.password_hash = password_hash
        page.snapshot_title = document.title
        page.snapshot_html = html
    db.commit()
    db.refresh(page)
    return page


@router.get("/publish/{slug}", response_model=PublishRead)
def get_published_page(slug: str, password: str | None = None, db: Session = Depends(get_db)) -> PublishedPage:
    page = db.scalar(select(PublishedPage).where(PublishedPage.slug == slug))
    if page is None:
        raise HTTPException(status_code=404, detail="Published page not found")
    if page.visibility == PublishVisibility.private:
        raise HTTPException(status_code=403, detail="Page is private")
    if page.visibility == PublishVisibility.password:
        if not password or not page.password_hash or not verify_password(password, page.password_hash):
            raise HTTPException(status_code=401, detail="Password required")
    return page
