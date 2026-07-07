import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

const execFileAsync = promisify(execFile);

async function hasCommand(command: string) {
  try {
    await execFileAsync(command, ["--version"], { timeout: 5_000, maxBuffer: 256 * 1024 });
    return true;
  } catch {
    return false;
  }
}

export async function GET() {
  const [pandoc, latexmk, xelatex] = await Promise.all([
    hasCommand("pandoc"),
    hasCommand("latexmk"),
    hasCommand("xelatex"),
  ]);
  return NextResponse.json({
    pandoc,
    latexmk,
    xelatex,
    canConvertWord: pandoc,
    canCompilePdf: latexmk || xelatex,
    compilerMode: latexmk ? "latexmk + XeLaTeX" : xelatex ? "XeLaTeX" : "not installed",
    dockerRequired: false,
  });
}

