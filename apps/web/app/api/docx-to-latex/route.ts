import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { NextResponse } from "next/server";
import { type TemplateKind, wrapLatex } from "@/lib/latexTemplates";

export const runtime = "nodejs";

const execFileAsync = promisify(execFile);

function normalizeTemplate(value: FormDataEntryValue | null): TemplateKind {
  return value === "academic" || value === "manuscript" || value === "official" ? value : "official";
}

export async function POST(request: Request) {
  const form = await request.formData();
  const file = form.get("file");
  const template = normalizeTemplate(form.get("template"));
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "??? .docx ??" }, { status: 400 });
  }

  const tempDir = await mkdtemp(path.join(tmpdir(), "manuvault-docx-"));
  try {
    const inputPath = path.join(tempDir, file.name || "input.docx");
    const outputPath = path.join(tempDir, "body.tex");
    await writeFile(inputPath, Buffer.from(await file.arrayBuffer()));
    await execFileAsync("pandoc", [inputPath, "-t", "latex", "-o", outputPath], {
      timeout: 45_000,
      maxBuffer: 8 * 1024 * 1024,
    });
    const body = await readFile(outputPath, "utf8");
    const title = file.name.replace(/\.docx$/i, "");
    return NextResponse.json({ latex: wrapLatex(body.trim(), title, template), title });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Word ? LaTeX ??";
    return NextResponse.json({ error: message }, { status: 500 });
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }
}
