# ManuVault Architecture

## Product Shape

ManuVault is a personal writing vault with structured projects, documents, templates, import/export, and publishing. The first phase is single-user oriented but keeps API and data boundaries ready for collaboration, versioning, search indexing, async conversion jobs, and real-time sync.

## Apps

```text
apps/web
  Next.js App Router frontend
  editor tabs: Markdown, rich text, LaTeX source, PDF preview
  project/document navigation and publish controls

apps/api
  FastAPI REST API
  SQLAlchemy persistence
  JWT auth
  Pandoc conversion service
  Dockerized LaTeX sandbox service
  local storage adapter with S3-compatible replacement boundary
```

## Core Data Flow

1. User signs up or logs in and receives a JWT.
2. Frontend stores the token in local storage for the MVP.
3. Project and document APIs scope all records to the authenticated user.
4. Documents store canonical `content` plus `format`.
5. Import/export routes convert through Pandoc when needed.
6. LaTeX compile writes a temporary source file and invokes a locked-down Docker container.
7. Generated artifacts are stored as files and linked through `artifacts`.
8. Publishing snapshots the current document to `published_pages` with access policy.

## Future Extensions

- Multi-user collaboration: add workspace membership and document ACLs.
- Versioning: persist append-only `document_versions` on save/publish.
- Real-time sync: Yjs updates stored in `collaboration_updates`.
- Search: push document metadata/content to Meilisearch from save events or Celery jobs.
- Storage: replace local disk adapter with S3/MinIO client without changing API routes.

## LaTeX Isolation

The backend never invokes a host TeX binary directly. It runs:

```text
docker run --rm
  --network none
  --memory 512m
  --cpus 1
  --read-only
  -v <tmp>:/work
  manuvault-texlive:latest
```

Inside the container, `latexmk` is invoked with XeLaTeX and `-no-shell-escape`. The backend enforces timeout and generated PDF size limits.

