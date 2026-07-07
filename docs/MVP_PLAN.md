# ManuVault MVP Implementation Plan

## Step 1: Foundation

Output: monorepo folders, Docker Compose, env examples, architecture docs, database schema, API route design.
Test: inspect docs and run infrastructure containers.

## Step 2: Backend

Output: FastAPI auth, project, document, import/export, publish, and LaTeX compile routes.
Test: `python -m compileall app`, then smoke test `/health` and authenticated flows.

## Step 3: Frontend

Output: Next.js login and project workbench with file tree, Markdown editor, Tiptap rich text editor, Monaco source editor, PDF preview, import/export, publish actions.
Test: `npm run typecheck`, `npm run build`, and browser acceptance flow.

## Step 4: Hardening

Output: replace local artifact storage with MinIO client, move conversion/compile to queue workers, add migrations, add tests, add Yjs provider.
Test: API integration tests, conversion fixtures, browser screenshots, and sandbox abuse cases.
