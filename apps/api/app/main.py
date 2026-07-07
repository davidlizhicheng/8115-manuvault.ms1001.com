from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.db.session import Base, engine
from app.routers import auth, convert, documents, latex, projects, publish

Base.metadata.create_all(bind=engine)

app = FastAPI(title="ManuVault API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/v1/auth", tags=["auth"])
app.include_router(projects.router, prefix="/api/v1/projects", tags=["projects"])
app.include_router(documents.router, prefix="/api/v1", tags=["documents"])
app.include_router(convert.router, prefix="/api/v1", tags=["conversion"])
app.include_router(latex.router, prefix="/api/v1/latex", tags=["latex"])
app.include_router(publish.router, prefix="/api/v1", tags=["publish"])


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}

