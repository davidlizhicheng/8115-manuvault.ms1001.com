import uuid

from fastapi import APIRouter, Depends, File, Form, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import Artifact, ArtifactKind, Document, DocumentFormat, User
from app.routers.documents import require_document, require_project
from app.services.auth import get_current_user
from app.services.conversion import convert_text, docx_to_latex, docx_to_markdown
from app.services.storage import artifact_path, save_upload, write_artifact

router = APIRouter()


@router.post("/projects/{project_id}/import/docx", response_model=dict)
def import_docx(
    project_id: uuid.UUID,
    file: UploadFile = File(...),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    require_project(db, project_id, user)
    upload_path = save_upload(file)
    markdown = docx_to_markdown(upload_path)
    title = upload_path.stem
    document = Document(
        project_id=project_id,
        owner_id=user.id,
        title=title,
        slug=title.lower().replace(" ", "-"),
        format=DocumentFormat.markdown,
        content=markdown,
        tags=[],
    )
    db.add(document)
    db.commit()
    db.refresh(document)
    return {"document_id": document.id, "title": document.title}


@router.post("/projects/{project_id}/import/docx-latex", response_model=dict)
def import_docx_as_latex(
    project_id: uuid.UUID,
    file: UploadFile = File(...),
    template: str = Form("official"),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    require_project(db, project_id, user)
    upload_path = save_upload(file)
    title = upload_path.stem
    latex = docx_to_latex(upload_path, title=title, template=template)
    document = Document(
        project_id=project_id,
        owner_id=user.id,
        title=f"{title} LaTeX",
        slug=f"{title.lower().replace(' ', '-')}-latex",
        format=DocumentFormat.latex,
        content=latex,
        tags=["word-import", template],
    )
    db.add(document)
    db.commit()
    db.refresh(document)
    return {"document_id": document.id, "title": document.title, "latex": latex}


@router.post("/documents/{document_id}/export/{kind}", response_model=dict)
def export_document(
    document_id: uuid.UUID,
    kind: ArtifactKind,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    document = require_document(db, document_id, user)
    if kind == ArtifactKind.md:
        data = document.content.encode("utf-8")
        suffix = ".md"
    elif kind == ArtifactKind.tex:
        data = document.content.encode("utf-8")
        suffix = ".tex"
    else:
        input_suffix = ".tex" if document.format == DocumentFormat.latex else ".md"
        data = convert_text(document.content, input_suffix, f".{kind.value}")
        suffix = f".{kind.value}"
    key, byte_size = write_artifact(suffix, data)
    artifact = Artifact(document_id=document.id, owner_id=user.id, kind=kind, storage_key=key, byte_size=byte_size)
    db.add(artifact)
    db.commit()
    db.refresh(artifact)
    return {
        "artifact_id": artifact.id,
        "kind": kind.value,
        "download_url": f"/api/v1/artifacts/{artifact.id}/download",
        "byte_size": byte_size,
    }


@router.get("/artifacts/{artifact_id}/download")
def download_artifact(
    artifact_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> FileResponse:
    artifact = db.get(Artifact, artifact_id)
    if artifact is None or artifact.owner_id != user.id:
        from fastapi import HTTPException

        raise HTTPException(status_code=404, detail="Artifact not found")
    return FileResponse(artifact_path(artifact.storage_key), filename=f"manuvault-export.{artifact.kind.value}")
