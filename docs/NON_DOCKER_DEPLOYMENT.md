# ManuVault Non-Docker Deployment

ManuVault must run on local machines and servers that do not provide Docker.

## Required Runtime Tools

For the Word-to-LaTeX and PDF compilation workflow, install these tools on the host:

- Node.js 20+
- Pandoc
- TeX Live with `xelatex`
- Recommended: `latexmk`

Docker is optional. It can be used later as an isolation layer, but it is not required for the default compile path.

## Linux Server Example

```bash
sudo apt-get update
sudo apt-get install -y pandoc texlive-xetex texlive-latex-recommended texlive-latex-extra texlive-lang-chinese latexmk
cd apps/web
npm install
npm run build
npm run start
```

## Windows Local Example

Install:

- Pandoc
- TeX Live

Then ensure `pandoc`, `xelatex`, and preferably `latexmk` are on `PATH`.

```powershell
cd apps\web
npm install
npm run dev
```

## Compile Strategy

The current Next.js API route `/api/compile-latex` uses:

1. `latexmk -xelatex -no-shell-escape` when available.
2. `xelatex -no-shell-escape` twice when `latexmk` is unavailable.

The route enforces:

- `-no-shell-escape`
- request timeout
- output PDF size limit
- temporary working directory cleanup

## Capability Check

`GET /api/capabilities` reports:

- Pandoc availability
- `latexmk` availability
- `xelatex` availability
- whether Word conversion and PDF compilation are currently usable
- `dockerRequired: false`

