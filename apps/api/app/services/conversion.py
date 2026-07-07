import subprocess
import tempfile
from pathlib import Path

from fastapi import HTTPException

from app.core.config import settings


def run_pandoc(
    input_path: Path,
    output_suffix: str,
    from_format: str | None = None,
    extra_args: list[str] | None = None,
) -> bytes:
    with tempfile.TemporaryDirectory(prefix="manuvault-pandoc-") as tmp:
        output_path = Path(tmp) / f"output{output_suffix}"
        cmd = [settings.pandoc_bin, str(input_path), "-o", str(output_path)]
        if from_format:
            cmd.extend(["-f", from_format])
        if extra_args:
            cmd.extend(extra_args)
        try:
            subprocess.run(cmd, check=True, capture_output=True, text=True, timeout=45)
        except FileNotFoundError as exc:
            raise HTTPException(status_code=503, detail="Pandoc is not installed or not on PATH") from exc
        except subprocess.TimeoutExpired as exc:
            raise HTTPException(status_code=504, detail="Pandoc conversion timed out") from exc
        except subprocess.CalledProcessError as exc:
            raise HTTPException(status_code=422, detail=exc.stderr[-1000:] or "Pandoc conversion failed") from exc
        return output_path.read_bytes()


def convert_text(content: str, input_suffix: str, output_suffix: str) -> bytes:
    with tempfile.TemporaryDirectory(prefix="manuvault-pandoc-src-") as tmp:
        input_path = Path(tmp) / f"input{input_suffix}"
        input_path.write_text(content, encoding="utf-8")
        return run_pandoc(input_path, output_suffix)


def docx_to_markdown(input_path: Path) -> str:
    data = run_pandoc(input_path, ".md")
    return data.decode("utf-8", errors="replace")


def run_pandoc_stdout(input_path: Path, to_format: str) -> str:
    cmd = [settings.pandoc_bin, str(input_path), "-t", to_format]
    try:
        result = subprocess.run(cmd, check=True, capture_output=True, text=True, timeout=45)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail="Pandoc is not installed or not on PATH") from exc
    except subprocess.TimeoutExpired as exc:
        raise HTTPException(status_code=504, detail="Pandoc conversion timed out") from exc
    except subprocess.CalledProcessError as exc:
        raise HTTPException(status_code=422, detail=exc.stderr[-1000:] or "Pandoc conversion failed") from exc
    return result.stdout


def latex_escape(value: str) -> str:
    replacements = {
        "\\": r"\textbackslash{}",
        "&": r"\&",
        "%": r"\%",
        "$": r"\$",
        "#": r"\#",
        "_": r"\_",
        "{": r"\{",
        "}": r"\}",
    }
    return "".join(replacements.get(char, char) for char in value)


def wrap_ctex_document(body: str, title: str, template: str = "official") -> str:
    escaped_title = latex_escape(title)
    if template == "academic":
        return f"""\\documentclass[UTF8,zihao=-4]{{ctexart}}
\\usepackage[a4paper,margin=2.5cm]{{geometry}}
\\usepackage{{hyperref}}
\\usepackage{{longtable,booktabs,array}}
\\title{{{escaped_title}}}
\\author{{ManuVault}}
\\date{{\\today}}
\\begin{{document}}
\\maketitle

\\begin{{abstract}}
请在这里补充摘要。
\\end{{abstract}}

{body}

\\end{{document}}
"""
    if template == "manuscript":
        return f"""\\documentclass[UTF8,zihao=-4,openany]{{ctexbook}}
\\usepackage[a4paper,margin=2.8cm]{{geometry}}
\\usepackage{{hyperref}}
\\usepackage{{longtable,booktabs,array}}
\\title{{{escaped_title}}}
\\author{{作者}}
\\date{{\\today}}
\\begin{{document}}
\\frontmatter
\\maketitle
\\tableofcontents
\\mainmatter

{body}

\\end{{document}}
"""
    return f"""\\documentclass[UTF8,zihao=-4]{{ctexart}}
\\usepackage[a4paper,top=3.7cm,bottom=3.5cm,left=2.8cm,right=2.6cm]{{geometry}}
\\usepackage{{setspace}}
\\usepackage{{hyperref}}
\\usepackage{{longtable,booktabs,array}}
\\setstretch{{1.5}}
\\pagestyle{{plain}}
\\title{{\\heiti\\zihao{{2}} {escaped_title}}}
\\author{{}}
\\date{{}}
\\begin{{document}}
\\maketitle
\\vspace{{-1.5em}}

{body}

\\end{{document}}
"""


def docx_to_latex(input_path: Path, title: str, template: str = "official") -> str:
    body = run_pandoc_stdout(input_path, "latex").strip()
    if not body:
        body = "% Word 文档没有提取到正文，请检查源文件。"
    return wrap_ctex_document(body, title=title, template=template)
