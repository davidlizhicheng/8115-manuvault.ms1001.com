import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

const execFileAsync = promisify(execFile);

async function commandExists(command: string) {
  try {
    await execFileAsync(command, ["--version"], { timeout: 5_000, maxBuffer: 256 * 1024 });
    return true;
  } catch {
    return false;
  }
}

async function compileWithLatexmk(tempDir: string) {
  await execFileAsync(
    "latexmk",
    [
      "-xelatex",
      "-interaction=nonstopmode",
      "-halt-on-error",
      "-file-line-error",
      "-no-shell-escape",
      "main.tex",
    ],
    { cwd: tempDir, timeout: 45_000, maxBuffer: 4 * 1024 * 1024 },
  );
}

async function compileWithXeLaTeX(tempDir: string) {
  for (let i = 0; i < 2; i += 1) {
    await execFileAsync(
      "xelatex",
      ["-interaction=nonstopmode", "-halt-on-error", "-file-line-error", "-no-shell-escape", "main.tex"],
      { cwd: tempDir, timeout: 45_000, maxBuffer: 4 * 1024 * 1024 },
    );
  }
}

export async function POST(request: Request) {
  const payload = await request.json().catch(() => ({}));
  const source = typeof payload.source === "string" ? payload.source : "";
  if (!source.trim()) {
    return NextResponse.json({ error: "LaTeX source is empty" }, { status: 400 });
  }

  const tempDir = await mkdtemp(path.join(tmpdir(), "manuvault-compile-"));
  try {
    await writeFile(path.join(tempDir, "main.tex"), source, "utf8");
    if (await commandExists("latexmk")) {
      await compileWithLatexmk(tempDir);
    } else if (await commandExists("xelatex")) {
      await compileWithXeLaTeX(tempDir);
    } else {
      return NextResponse.json(
        { error: "No LaTeX compiler found on this host. Install TeX Live with latexmk/xelatex. Docker is optional, not required." },
        { status: 503 },
      );
    }

    const pdf = await readFile(path.join(tempDir, "main.pdf"));
    if (pdf.byteLength > 10 * 1024 * 1024) {
      return NextResponse.json({ error: "Generated PDF exceeds 10MB limit" }, { status: 413 });
    }
    return new NextResponse(pdf, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'inline; filename="manuvault.pdf"',
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "LaTeX compilation failed";
    return NextResponse.json({ error: message.slice(-2000) }, { status: 422 });
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }
}
