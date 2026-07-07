from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import Artifact, ArtifactKind, User
from app.routers.documents import require_document
from app.schemas import LatexCompileRequest
from app.services.auth import get_current_user
from app.services.latex import compile_latex_source
from app.services.storage import write_artifact

router = APIRouter()


@router.post("/compile", response_model=dict)
def compile_latex(
    payload: LatexCompileRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    document = require_document(db, payload.document_id, user) if payload.document_id else None
    data = compile_latex_source(payload.source)
    key, byte_size = write_artifact(".pdf", data)
    artifact = Artifact(
        document_id=document.id if document else None,
        owner_id=user.id,
        kind=ArtifactKind.pdf,
        storage_key=key,
        byte_size=byte_size,
    )
    db.add(artifact)
    db.commit()
    db.refresh(artifact)
    return {
        "artifact_id": artifact.id,
        "download_url": f"/api/v1/artifacts/{artifact.id}/download",
        "byte_size": byte_size,
    }

