import re
import uuid

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.models import Document, DocumentLink

WIKI_LINK_RE = re.compile(r"\[\[([^\]]+)\]\]")
TAG_RE = re.compile(r"(?:^|\s)#([\w\u4e00-\u9fff-]+)")


def extract_wiki_titles(content: str) -> list[str]:
    return [match.group(1).strip() for match in WIKI_LINK_RE.finditer(content) if match.group(1).strip()]


def extract_tags(content: str) -> list[str]:
    return sorted(set(match.group(1) for match in TAG_RE.finditer(content)))


def refresh_document_links(db: Session, document: Document) -> None:
    db.execute(delete(DocumentLink).where(DocumentLink.source_document_id == document.id))
    titles = extract_wiki_titles(document.content)
    if not titles:
        return
    target_docs = db.scalars(
        select(Document).where(Document.project_id == document.project_id, Document.title.in_(titles))
    ).all()
    by_title = {item.title: item.id for item in target_docs}
    for title in titles:
        db.add(
            DocumentLink(
                source_document_id=document.id,
                target_document_id=by_title.get(title),
                target_title=title,
            )
        )


def graph_for_project(db: Session, project_id: uuid.UUID) -> dict:
    docs = db.scalars(select(Document).where(Document.project_id == project_id)).all()
    links = db.scalars(
        select(DocumentLink).join(Document, Document.id == DocumentLink.source_document_id).where(Document.project_id == project_id)
    ).all()
    nodes = [{"id": str(doc.id), "label": doc.title, "tags": doc.tags} for doc in docs]
    edges = [
        {
            "source": str(link.source_document_id),
            "target": str(link.target_document_id) if link.target_document_id else link.target_title,
            "label": link.target_title,
        }
        for link in links
    ]
    return {"nodes": nodes, "edges": edges}

