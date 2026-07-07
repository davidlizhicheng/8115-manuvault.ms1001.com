# ManuVault

ManuVault is a personal full-stack writing platform for Markdown, rich text, LaTeX, templates, import/export, publishing, and future collaboration.

## Stack

- Frontend: Next.js, React, TypeScript, Tiptap, Monaco Editor, TailwindCSS
- Backend: FastAPI
- Database: PostgreSQL
- Cache/Queue: Redis, future Celery jobs
- Storage: S3-compatible storage / MinIO-ready local adapter
- Search: Meilisearch-ready indexing boundary
- Conversion: Pandoc
- LaTeX: isolated Docker sandbox with TeX Live, latexmk, XeLaTeX, no shell escape
- Collaboration-ready boundary: Yjs document update table and API placeholders

## Repository Layout

```text
apps/
  api/      FastAPI backend
  web/      Next.js frontend
docs/       architecture, schema, API route design
infra/      Docker compose and LaTeX sandbox image
storage/    local development object storage mount
```

## Quick Start

1. Copy env files.

```powershell
Copy-Item .env.example .env
Copy-Item apps\api\.env.example apps\api\.env
Copy-Item apps\web\.env.example apps\web\.env.local
```

2. Start infrastructure.

```powershell
docker compose up -d postgres redis meilisearch minio
```

3. Start backend.

```powershell
cd apps\api
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -e .
uvicorn app.main:app --reload --port 8000
```

4. Start frontend.

```powershell
cd apps\web
npm install
npm run dev
```

Open http://localhost:3000.

## LaTeX Compilation

The frontend `/api/compile-latex` route does not require Docker. It compiles on the local/server host with TeX Live:

- `latexmk -xelatex -no-shell-escape` when `latexmk` is available
- fallback to two `xelatex -no-shell-escape` passes
- timeout and output size limits
- temporary working directory cleanup

See `docs/NON_DOCKER_DEPLOYMENT.md` for server setup without Docker.

Docker remains an optional isolation layer for the FastAPI service. When enabled, that service runs `latexmk` inside a dedicated Docker image:

- `-no-shell-escape`
- XeLaTeX only
- subprocess timeout
- Docker memory and CPU limits
- network disabled
- mounted temporary work directory
- PDF output size limit

Build it once:

```powershell
docker build -t manuvault-texlive:latest infra\latex-sandbox
```

## First Phase Features

- User registration and login
- Project management
- Document management
- Markdown editor
- Rich text editor
- LaTeX source editor
- One-click LaTeX compile to PDF
- PDF preview
- Import docx
- Export docx, pdf, tex, md
- Basic public/private/password/link publishing
