# API Routes

Base URL: `/api/v1`

## Auth

- `POST /auth/register` - create user and return token
- `POST /auth/login` - return token
- `GET /auth/me` - current user

## Projects

- `GET /projects` - list owned projects
- `POST /projects` - create project
- `GET /projects/{project_id}` - get project
- `PATCH /projects/{project_id}` - update project
- `DELETE /projects/{project_id}` - delete project

## Documents

- `GET /projects/{project_id}/documents` - list project documents as file tree rows
- `POST /projects/{project_id}/documents` - create document
- `GET /documents/{document_id}` - get document, backlinks, outbound links
- `PATCH /documents/{document_id}` - save document
- `DELETE /documents/{document_id}` - delete document
- `GET /documents/{document_id}/graph` - graph nodes/edges for project knowledge graph

## Import/Export

- `POST /projects/{project_id}/import/docx` - import docx through Pandoc
- `POST /documents/{document_id}/export/{kind}` - export `docx`, `pdf`, `tex`, or `md`

## LaTeX

- `POST /latex/compile` - compile source to PDF artifact

Security limits:

- Docker container only
- no network
- no shell escape
- CPU/memory limits
- server-side timeout
- output byte-size cap

## Publishing

- `POST /documents/{document_id}/publish` - publish snapshot
- `GET /publish/{slug}` - read public/link/password page metadata and content

