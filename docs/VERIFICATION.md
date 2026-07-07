# Verification

## Backend

```powershell
cd apps\api
python -m compileall app
uvicorn app.main:app --reload --port 8000
```

Smoke checks:

```powershell
Invoke-RestMethod http://localhost:8000/health
```

## Frontend

```powershell
cd apps\web
npm install
npm run typecheck
npm run build
npm run dev
```

## LaTeX Sandbox

```powershell
docker build -t manuvault-texlive:latest infra\latex-sandbox
```

The compile endpoint should reject host execution and use Docker with:

- `--network none`
- `--memory 512m`
- `--cpus 1`
- `--read-only`
- `latexmk -xelatex -no-shell-escape`
- backend timeout and output size checks

## Manual Acceptance Flow

1. Register or login.
2. Create a project.
3. Create Markdown, rich text, and LaTeX documents.
4. Save content containing `[[Another Document]]` and `#tag`.
5. Confirm backlink/graph counts update after save.
6. Compile LaTeX and preview PDF.
7. Import a docx file.
8. Export md, tex, docx, and pdf.
9. Publish with link visibility and open `/publish/{slug}`.
