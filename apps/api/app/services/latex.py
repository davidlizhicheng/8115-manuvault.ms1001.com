import subprocess
import tempfile
from pathlib import Path
from shutil import which

from fastapi import HTTPException

from app.core.config import settings


def _run_checked(cmd: list[str], workdir: Path) -> None:
    try:
        subprocess.run(
            cmd,
            cwd=workdir,
            check=True,
            capture_output=True,
            text=True,
            timeout=settings.latex_timeout_seconds,
        )
    except subprocess.TimeoutExpired as exc:
        raise HTTPException(status_code=504, detail="LaTeX compilation timed out") from exc
    except subprocess.CalledProcessError as exc:
        detail = (exc.stderr or exc.stdout or "LaTeX compilation failed")[-2000:]
        raise HTTPException(status_code=422, detail=detail) from exc


def _compile_with_local_tex(workdir: Path) -> bool:
    if which("latexmk"):
        _run_checked(
            [
                "latexmk",
                "-xelatex",
                "-interaction=nonstopmode",
                "-halt-on-error",
                "-file-line-error",
                "-no-shell-escape",
                "main.tex",
            ],
            workdir,
        )
        return True
    if which("xelatex"):
        cmd = [
            "xelatex",
            "-interaction=nonstopmode",
            "-halt-on-error",
            "-file-line-error",
            "-no-shell-escape",
            "main.tex",
        ]
        _run_checked(cmd, workdir)
        _run_checked(cmd, workdir)
        return True
    return False


def _compile_with_optional_docker(workdir: Path) -> bool:
    if not which("docker"):
        return False
    cmd = [
        "docker",
        "run",
        "--rm",
        "--network",
        "none",
        "--memory",
        settings.latex_memory,
        "--cpus",
        settings.latex_cpus,
        "--read-only",
        "-v",
        f"{workdir}:/work",
        settings.latex_docker_image,
        "-xelatex",
        "-interaction=nonstopmode",
        "-halt-on-error",
        "-file-line-error",
        "-no-shell-escape",
        "main.tex",
    ]
    try:
        result = subprocess.run(
            cmd,
            cwd=workdir,
            check=False,
            capture_output=True,
            text=True,
            timeout=settings.latex_timeout_seconds,
        )
    except (FileNotFoundError, subprocess.TimeoutExpired):
        return False
    if result.returncode != 0:
        detail = (result.stderr or result.stdout or "Docker LaTeX compilation failed")[-2000:]
        raise HTTPException(status_code=422, detail=detail)
    return True


def compile_latex_source(source: str) -> bytes:
    with tempfile.TemporaryDirectory(prefix="manuvault-latex-") as tmp:
        workdir = Path(tmp)
        tex_path = workdir / "main.tex"
        pdf_path = workdir / "main.pdf"
        tex_path.write_text(source, encoding="utf-8")
        compiled = _compile_with_local_tex(workdir) or _compile_with_optional_docker(workdir)
        if not compiled:
            raise HTTPException(
                status_code=503,
                detail="No LaTeX compiler found. Install TeX Live with latexmk/xelatex on this host. Docker is optional, not required.",
            )
        if not pdf_path.exists():
            raise HTTPException(status_code=422, detail="LaTeX compilation finished without producing a PDF")
        byte_size = pdf_path.stat().st_size
        if byte_size > settings.latex_output_max_bytes:
            raise HTTPException(status_code=413, detail="Generated PDF exceeds output size limit")
        return pdf_path.read_bytes()
