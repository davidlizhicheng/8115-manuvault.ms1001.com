"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BookMarked,
  BookOpen,
  Braces,
  Cloud,
  Copy,
  Download,
  Eye,
  FilePlus2,
  FileText,
  FileUp,
  Folder,
  FolderPlus,
  GitBranch,
  GraduationCap,
  GripVertical,
  History,
  KeyRound,
  Landmark,
  Layers,
  Link2,
  Lock,
  Network,
  PanelLeft,
  Play,
  RefreshCcw,
  Search,
  Send,
  ShieldCheck,
  Tags,
  Upload,
  Users,
} from "lucide-react";
import { starterTemplate, templateMeta, type TemplateKind } from "@/lib/latexTemplates";
import { RichTextEditor } from "@/components/RichTextEditor";

type Capabilities = {
  pandoc: boolean;
  latexmk: boolean;
  xelatex: boolean;
  canConvertWord: boolean;
  canCompilePdf: boolean;
  compilerMode: string;
  dockerRequired: boolean;
};

type WorkspaceMode = "library" | "book";
type EditorMode = "markdown" | "richtext" | "latex" | "source" | "preview";
type FormatMode = "markdown" | "latex" | "word" | "pdf" | "html";
type FolderItem = { name: string; docs: string[] };

const txt = {
  product: "\u4e2a\u4eba\u77e5\u8bc6\u5e93\u3001\u5199\u4f5c\u3001\u51fa\u4e66\u4e0e\u53d1\u5e03\u5e73\u53f0",
  login: "\u767b\u5f55",
  search: "\u5168\u6587\u641c\u7d22",
  compilePdf: "\u7f16\u8bd1 PDF",
  compileBook: "\u7f16\u8bd1\u5168\u4e66 PDF",
  libraryMode: "\u6587\u5e93\u6a21\u5f0f",
  bookMode: "\u4e66\u7c4d\u6a21\u5f0f",
  directory: "\u76ee\u5f55",
  newFolder: "\u65b0\u5efa\u6587\u4ef6\u5939",
  newDoc: "\u65b0\u5efa\u6587\u6863",
  templates: "\u5199\u4f5c\u6a21\u677f",
  uploadWord: "\u4e0a\u4f20 Word \u751f\u6210 LaTeX",
  importFiles: "\u62d6\u5165\u6587\u4ef6\u5939 / \u5bfc\u5165 Markdown / HTML / PDF",
  folderCreated: "\u5df2\u65b0\u5efa\u6587\u4ef6\u5939",
  docCreated: "\u5df2\u65b0\u5efa\u6587\u6863",
  fileImported: "\u5df2\u5bfc\u5165\u6587\u4ef6",
  copied: "LaTeX \u5df2\u590d\u5236",
  statusReady: "\u9009\u62e9\u6a21\u677f\u3001\u4e0a\u4f20 Word\uff0c\u6216\u5728\u6587\u5e93\u91cc\u65b0\u5efa\u6587\u4ef6\u3002",
  converting: "\u6b63\u5728\u8f6c\u6362",
  convertFailed: "\u8f6c\u6362\u5931\u8d25",
  convertDone: "Word \u5df2\u8f6c\u6362\u4e3a\u5b8c\u6574 XeLaTeX \u6e90\u7801\uff0c\u53ef\u4ee5\u76f4\u63a5\u70b9\u201c\u7f16\u8bd1 PDF\u201d\u3002",
  compilingDoc: "\u6b63\u5728\u7f16\u8bd1 PDF\uff1a\u670d\u52a1\u5668\u672c\u673a TeX Live \u8def\u5f84\uff0c\u7981\u7528 shell-escape\uff0c\u4e0d\u4f9d\u8d56 Docker\u3002",
  compilingBook: "\u6b63\u5728\u628a\u591a\u4e2a\u7ae0\u8282\u7ec4\u88c5\u4e3a\u4e00\u672c LaTeX \u4e66\u5e76\u7f16\u8bd1 PDF\u3002",
  compileFailed: "\u7f16\u8bd1\u5931\u8d25\uff1a\u8bf7\u68c0\u67e5 LaTeX \u6e90\u7801\u6216\u670d\u52a1\u5668 TeX Live\u3002",
  compileDone: "PDF \u7f16\u8bd1\u5b8c\u6210",
  markdown: "Markdown",
  richtext: "\u5bcc\u6587\u672c",
  latex: "LaTeX",
  source: "\u6e90\u7801",
  preview: "\u9884\u89c8",
  formula: "\u516c\u5f0f / \u5f15\u7528 / BibTeX",
  multiFile: "\u591a\u6587\u4ef6\u7ec4\u5408",
  fiveFormatSync: "\u4e94\u683c\u5f0f\u540c\u6b65",
  canonicalDoc: "\u7edf\u4e00\u6587\u6863\u5bf9\u8c61",
  liveTranslation: "\u4e2d\u82f1\u5b9e\u65f6\u7ffb\u8bd1",
  chinese: "\u4e2d\u6587",
  english: "\u82f1\u6587",
  syncHint: "\u7f16\u8f91\u4efb\u610f\u683c\u5f0f\uff0cMarkdown / LaTeX / Word / PDF / HTML \u4f1a\u540c\u6b65\u66f4\u65b0\u3002",
  cover: "\u5c01\u9762",
  toc: "\u76ee\u5f55",
  chapters: "\u7ae0\u8282",
  references: "\u53c2\u8003\u6587\u732e",
  pdfHint: "PDF \u9884\u89c8\u533a\u3002\u4e0a\u4f20 Word \u6216\u7f16\u8f91\u6a21\u677f\u540e\u70b9\u51fb\u201c\u7f16\u8bd1 PDF\u201d\uff0c\u6210\u529f\u540e\u8fd9\u91cc\u4f1a\u663e\u793a\u751f\u6210\u7ed3\u679c\u3002",
  bookHint: "\u4e66\u7c4d\u9884\u89c8\u533a\u3002\u591a\u4e2a\u7ae0\u8282\u4f1a\u7ec4\u5408\u6210\u4e00\u672c LaTeX \u4e66\uff0c\u7f16\u8bd1\u540e\u663e\u793a\u5168\u4e66 PDF\u3002",
  capability: "\u80fd\u529b\u4e0e\u72b6\u6001",
  mode: "\u6a21\u5f0f",
  singleDoc: "\u5355\u6587\u6863 / \u6587\u5e93",
  bookPublish: "\u4e66\u7c4d / \u51fa\u7248",
  exportPublish: "\u5bfc\u51fa\u4e0e\u53d1\u5e03",
  tags: "\u6807\u7b7e",
  backlinks: "\u53cd\u5411\u94fe\u63a5",
  graph: "\u77e5\u8bc6\u56fe\u8c31",
  public: "\u516c\u5f00",
  private: "\u79c1\u5bc6",
  password: "\u5bc6\u7801",
  linkOnly: "\u4ec5\u94fe\u63a5",
  version: "\u7248\u672c\u7ba1\u7406",
  collaboration: "\u591a\u4eba\u534f\u4f5c",
  sync: "\u5b9e\u65f6\u540c\u6b65",
  yjs: "Yjs \u6269\u5c55",
  acl: "\u6743\u9650\u63a7\u5236",
  audit: "\u53d1\u5e03\u5ba1\u8ba1",
};

const icons = {
  official: Landmark,
  academic: GraduationCap,
  manuscript: BookMarked,
};

const folders = [
  { name: "\u516c\u6587", docs: ["\u4f1a\u8bae\u901a\u77e5.docx", "\u8bf7\u793a\u6a21\u677f.md", "\u5236\u5ea6\u6c47\u7f16.tex"] },
  { name: "\u8bba\u6587", docs: ["\u7814\u7a76\u7efc\u8ff0.md", "\u5b9e\u9a8c\u8bb0\u5f55.ipynb", "\u6295\u7a3f\u7248\u672c.tex"] },
  { name: "\u4e66\u7a3f", docs: ["\u7b2c\u4e00\u7ae0.md", "\u7b2c\u4e8c\u7ae0.md", "\u5168\u4e66.tex"] },
  { name: "\u53d1\u5e03", docs: ["\u516c\u5f00\u9875\u9762.html", "\u4ec5\u94fe\u63a5\u9875\u9762.md"] },
];

const bookChapters = [
  { part: "frontmatter", title: "\u524d\u8a00", format: "Markdown", status: "\u5df2\u5b8c\u6210" },
  { part: "mainmatter", title: "\u7b2c\u4e00\u7ae0 \u4e2a\u4eba\u77e5\u8bc6\u5e93", format: "Markdown -> LaTeX", status: "\u4fee\u8ba2\u4e2d" },
  { part: "mainmatter", title: "\u7b2c\u4e8c\u7ae0 \u516c\u6587\u4e0e\u8bba\u6587", format: "LaTeX", status: "\u8349\u7a3f" },
  { part: "mainmatter", title: "\u7b2c\u4e09\u7ae0 \u53d1\u5e03\u4e0e\u5f52\u6863", format: "\u5bcc\u6587\u672c", status: "\u8349\u7a3f" },
  { part: "backmatter", title: "\u9644\u5f55\u4e0e\u53c2\u8003\u6587\u732e", format: "BibTeX/LaTeX", status: "\u5f85\u8865\u5145" },
];

const backlinks = ["\u9879\u76ee\u603b\u89c8", "\u53d1\u5e03\u9875\u9762", "\u8bba\u6587\u8349\u7a3f", "\u7b2c\u4e00\u7ae0 \u4e2a\u4eba\u77e5\u8bc6\u5e93"];
const tags = ["\u516c\u6587", "LaTeX", "Word\u5bfc\u5165", "\u53ef\u53d1\u5e03", "\u51fa\u4e66"];
const graphNodes = ["Word", "LaTeX", "PDF", "\u516c\u6587\u6a21\u677f", "\u53d1\u5e03\u9875", "\u53cc\u94fe", "\u4e66\u7a3f"];

const initialMarkdown = "# \u516c\u6587\u6a21\u677f\n\n\u5404\u90e8\u95e8\uff1a\n\n\u8fd9\u91cc\u5f00\u59cb\u64b0\u5199\u516c\u6587\u6b63\u6587\u3002\n\n#tag/\u516c\u6587 [[\u9879\u76ee\u603b\u89c8]]";

function markdownToLatex(markdown: string) {
  const body = markdown
    .replace(/^# (.+)$/gm, "\\section{$1}")
    .replace(/^## (.+)$/gm, "\\subsection{$1}")
    .replace(/\[\[([^\]]+)\]\]/g, "$1")
    .replace(/#tag\/[^\s]+/g, "");
  return starterTemplate("official").replace("\u5404\u90e8\u95e8\uff1a\n\n\u8fd9\u91cc\u5f00\u59cb\u64b0\u5199\u516c\u6587\u6b63\u6587\u3002\n\n\\vspace{2em}\n\\hfill \u53d1\u6587\u5355\u4f4d\n\n\\hfill \\today", body);
}

function markdownToHtml(markdown: string) {
  return markdown
    .split("\n")
    .map((line) => {
      if (line.startsWith("# ")) return `<h1>${line.slice(2)}</h1>`;
      if (line.startsWith("## ")) return `<h2>${line.slice(3)}</h2>`;
      if (!line.trim()) return "";
      return `<p>${line.replace(/\[\[([^\]]+)\]\]/g, "<a>$1</a>")}</p>`;
    })
    .join("\n");
}

function normalizeToMarkdown(value: string, format: FormatMode) {
  if (format === "markdown") return value;
  if (format === "html") {
    return value
      .replace(/<h1>(.*?)<\/h1>/g, "# $1\n\n")
      .replace(/<h2>(.*?)<\/h2>/g, "## $1\n\n")
      .replace(/<p>(.*?)<\/p>/g, "$1\n\n")
      .replace(/<br\s*\/?>/g, "\n")
      .replace(/<[^>]+>/g, "")
      .trim();
  }
  if (format === "latex") {
    return value
      .replace(/\\section\{([^}]+)\}/g, "# $1")
      .replace(/\\subsection\{([^}]+)\}/g, "## $1")
      .replace(/\\[a-zA-Z]+\*?(?:\[[^\]]*\])?(?:\{[^}]*\})?/g, "")
      .replace(/[{}]/g, "")
      .trim();
  }
  return value;
}

function translateZhToEn(value: string) {
  return value
    .replaceAll("\u516c\u6587\u6a21\u677f", "Official document template")
    .replaceAll("\u5404\u90e8\u95e8\uff1a", "All departments:")
    .replaceAll("\u5404\u90e8\u95e8", "All departments")
    .replaceAll("\u8fd9\u91cc\u5f00\u59cb\u64b0\u5199\u516c\u6587\u6b63\u6587\u3002", "Start writing the official document body here.")
    .replaceAll("\u8fd9\u91cc\u5f00\u59cb\u64b0\u5199\u516c\u6587\u6b63\u6587", "Start writing the official document body here")
    .replaceAll("\u9879\u76ee\u603b\u89c8", "Project overview")
    .replaceAll("\u516c\u6587", "official document");
}

function translateEnToZh(value: string) {
  return value
    .replaceAll("Official document template", "\u516c\u6587\u6a21\u677f")
    .replaceAll("All departments", "\u5404\u90e8\u95e8")
    .replaceAll("Start writing the official document body here", "\u8fd9\u91cc\u5f00\u59cb\u64b0\u5199\u516c\u6587\u6b63\u6587")
    .replaceAll("Project overview", "\u9879\u76ee\u603b\u89c8")
    .replaceAll("official document", "\u516c\u6587");
}

export default function StudioPage() {
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>("library");
  const [libraryFolders, setLibraryFolders] = useState<FolderItem[]>(folders);
  const [selectedFolder, setSelectedFolder] = useState(folders[0].name);
  const [template, setTemplate] = useState<TemplateKind>("official");
  const [latex, setLatex] = useState(starterTemplate("official"));
  const [canonicalMarkdown, setCanonicalMarkdown] = useState(initialMarkdown);
  const [richHtml, setRichHtml] = useState(markdownToHtml(initialMarkdown));
  const [formatMode, setFormatMode] = useState<FormatMode>("markdown");
  const [englishText, setEnglishText] = useState(translateZhToEn(initialMarkdown));
  const [title, setTitle] = useState(templateMeta.official.title);
  const [status, setStatus] = useState(txt.statusReady);
  const [pdfUrl, setPdfUrl] = useState("");
  const [activeEditor, setActiveEditor] = useState<EditorMode>("latex");
  const [publishMode, setPublishMode] = useState<string>(txt.linkOnly);
  const [capabilities, setCapabilities] = useState<Capabilities | null>(null);

  const byteSize = useMemo(() => new Blob([latex]).size, [latex]);
  const formatViews = useMemo(() => {
    const nextLatex = markdownToLatex(canonicalMarkdown);
    return {
      markdown: canonicalMarkdown,
      latex: nextLatex,
      word: `DOCX projection\n\n${canonicalMarkdown}`,
      pdf: `PDF projection\n\n${canonicalMarkdown}`,
      html: markdownToHtml(canonicalMarkdown),
    };
  }, [canonicalMarkdown]);

  useEffect(() => {
    fetch("/api/capabilities")
      .then((response) => response.json())
      .then((payload) => setCapabilities(payload))
      .catch(() => setCapabilities(null));
  }, []);

  function applyTemplate(next: TemplateKind) {
    setTemplate(next);
    setTitle(templateMeta[next].title);
    const nextMarkdown = next === "manuscript" ? "# \u7b2c\u4e00\u7ae0\n\n\u8fd9\u91cc\u5f00\u59cb\u4e66\u7a3f\u6b63\u6587\u3002" : initialMarkdown;
    setCanonicalMarkdown(nextMarkdown);
    setRichHtml(markdownToHtml(nextMarkdown));
    setEnglishText(translateZhToEn(nextMarkdown));
    setLatex(starterTemplate(next));
    setPdfUrl("");
    setStatus(`\u5df2\u8f7d\u5165${templateMeta[next].title}`);
    setActiveEditor("latex");
  }

  async function convertWord(file?: File) {
    if (!file) return;
    setStatus(`${txt.converting} ${file.name}`);
    const form = new FormData();
    form.append("file", file);
    form.append("template", template);
    const response = await fetch("/api/docx-to-latex", { method: "POST", body: form });
    const payload = await response.json();
    if (!response.ok) {
      setStatus(payload.error ?? txt.convertFailed);
      return;
    }
    setTitle(payload.title);
    setLatex(payload.latex);
    const nextMarkdown = normalizeToMarkdown(payload.latex, "latex");
    setCanonicalMarkdown(nextMarkdown);
    setRichHtml(markdownToHtml(nextMarkdown));
    setEnglishText(translateZhToEn(nextMarkdown));
    setPdfUrl("");
    setActiveEditor("latex");
    setFormatMode("latex");
    setStatus(txt.convertDone);
  }

  async function compilePdf() {
    setStatus(workspaceMode === "book" ? txt.compilingBook : txt.compilingDoc);
    if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    const response = await fetch("/api/compile-latex", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ source: formatViews.latex }),
    });
    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      setStatus(payload.error ?? txt.compileFailed);
      return;
    }
    const blob = await response.blob();
    const nextUrl = URL.createObjectURL(blob);
    setPdfUrl(nextUrl);
    setStatus(`${txt.compileDone}: ${Math.ceil(blob.size / 1024)} KB`);
  }

  async function copyLatex() {
    await navigator.clipboard.writeText(formatViews.latex);
    setStatus(txt.copied);
  }

  function downloadTex() {
    const blob = new Blob([formatViews.latex], { type: "application/x-tex;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${title || "manuvault"}.tex`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function createFolder() {
    const name = `\u65b0\u6587\u4ef6\u5939 ${libraryFolders.length + 1}`;
    setLibraryFolders((items) => [...items, { name, docs: [] }]);
    setSelectedFolder(name);
    setStatus(`${txt.folderCreated}: ${name}`);
  }

  function createDocument() {
    const name = `\u65b0\u6587\u6863 ${Date.now().toString().slice(-4)}.md`;
    setLibraryFolders((items) =>
      items.map((folder) =>
        folder.name === selectedFolder ? { ...folder, docs: [...folder.docs, name] } : folder,
      ),
    );
    setCanonicalMarkdown(`# ${name.replace(/\.[^.]+$/, "")}\n\n`);
    setRichHtml(markdownToHtml(`# ${name.replace(/\.[^.]+$/, "")}\n\n`));
    setEnglishText(`# ${name.replace(/\.[^.]+$/, "")}\n\n`);
    setTitle(name.replace(/\.[^.]+$/, ""));
    setFormatMode("markdown");
    setStatus(`${txt.docCreated}: ${name}`);
  }

  async function importFiles(files?: FileList | null) {
    if (!files?.length) return;
    const grouped = new Map<string, string[]>();

    Array.from(files).forEach((file) => {
      const relativePath = file.webkitRelativePath || file.name;
      const parts = relativePath.split("/").filter(Boolean);
      const folderName = parts.length > 1 ? parts[0] : selectedFolder;
      const docName = parts.length > 1 ? parts.slice(1).join("/") : file.name;
      grouped.set(folderName, [...(grouped.get(folderName) ?? []), docName]);
    });

    setLibraryFolders((items) => {
      const next = [...items];
      grouped.forEach((docs, folderName) => {
        const index = next.findIndex((folder) => folder.name === folderName);
        if (index >= 0) {
          const existingDocs = new Set(next[index].docs);
          next[index] = {
            ...next[index],
            docs: [...next[index].docs, ...docs.filter((doc) => !existingDocs.has(doc))],
          };
          return;
        }
        next.push({ name: folderName, docs });
      });
      return next;
    });

    const folderNames = Array.from(grouped.keys());
    setSelectedFolder(folderNames[0] ?? selectedFolder);
    setStatus(`${txt.fileImported}: ${Array.from(files).length} 个文件，${folderNames.length} 个目录`);
  }

  function updateFormat(value: string) {
    const nextMarkdown = normalizeToMarkdown(value, formatMode);
    setCanonicalMarkdown(nextMarkdown);
    setRichHtml(markdownToHtml(nextMarkdown));
    setLatex(markdownToLatex(nextMarkdown));
    setEnglishText(translateZhToEn(nextMarkdown));
  }

  function updateChinese(value: string) {
    setCanonicalMarkdown(value);
    setRichHtml(markdownToHtml(value));
    setLatex(markdownToLatex(value));
    setEnglishText(translateZhToEn(value));
  }

  function updateEnglish(value: string) {
    setEnglishText(value);
    const nextChinese = translateEnToZh(value);
    setCanonicalMarkdown(nextChinese);
    setRichHtml(markdownToHtml(nextChinese));
    setLatex(markdownToLatex(nextChinese));
  }

  function updateRichText(value: string) {
    setRichHtml(value);
    const nextMarkdown = normalizeToMarkdown(value, "html");
    setCanonicalMarkdown(nextMarkdown);
    setLatex(markdownToLatex(nextMarkdown));
    setEnglishText(translateZhToEn(nextMarkdown));
  }

  return (
    <main className="min-h-screen bg-paper text-ink">
      <header className="border-b border-line bg-[#f3eedf] px-5 py-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-clay">ManuVault</div>
            <h1 className="text-2xl font-semibold">{txt.product}</h1>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <button className="flex items-center gap-2 border border-line bg-white px-3 py-2"><KeyRound className="h-4 w-4" />{txt.login}</button>
            <button className="flex items-center gap-2 border border-line bg-white px-3 py-2"><Search className="h-4 w-4" />{txt.search}</button>
            <button className="flex items-center gap-2 bg-ink px-3 py-2 text-white" onClick={compilePdf}><Play className="h-4 w-4" />{txt.compilePdf}</button>
          </div>
        </div>
      </header>

      <div className="grid min-h-[calc(100vh-73px)] grid-cols-[320px_minmax(0,1fr)_360px]">
        <aside className="border-r border-line bg-[#eee8d7] p-4">
          <div className="mb-4 grid grid-cols-2 gap-2">
            <button onClick={() => setWorkspaceMode("library")} className={`flex items-center justify-center gap-2 border px-3 py-2 text-sm font-semibold ${workspaceMode === "library" ? "border-blue bg-white" : "border-line bg-[#fbfaf5]"}`}>
              <PanelLeft className="h-4 w-4" />{txt.libraryMode}
            </button>
            <button onClick={() => setWorkspaceMode("book")} className={`flex items-center justify-center gap-2 border px-3 py-2 text-sm font-semibold ${workspaceMode === "book" ? "border-blue bg-white" : "border-line bg-[#fbfaf5]"}`}>
              <BookOpen className="h-4 w-4" />{txt.bookMode}
            </button>
          </div>

          <section className="mb-4 border border-line bg-white p-3">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold"><Network className="h-4 w-4 text-clay" />{txt.directory}</div>
              <div className="flex gap-1">
                <button className="flex items-center gap-1 border border-line px-2 py-1 text-xs" title={txt.newFolder} onClick={createFolder}><FolderPlus className="h-4 w-4" />{txt.newFolder}</button>
                <button className="flex items-center gap-1 border border-line px-2 py-1 text-xs" title={txt.newDoc} onClick={createDocument}><FilePlus2 className="h-4 w-4" />{txt.newDoc}</button>
              </div>
            </div>

            {workspaceMode === "library" ? (
              <div className="space-y-3 text-sm">
                {libraryFolders.map((folder) => (
                  <div key={folder.name}>
                    <button
                      className={`mb-1 flex w-full items-center gap-2 px-1 py-1 text-left font-semibold ${selectedFolder === folder.name ? "bg-[#eef5fb]" : ""}`}
                      onClick={() => setSelectedFolder(folder.name)}
                    >
                      <Folder className="h-4 w-4 text-clay" />{folder.name}
                    </button>
                    <div className="ml-5 space-y-1">
                      {folder.docs.map((doc) => (
                        <button
                          key={doc}
                          className="flex w-full items-center gap-2 border border-transparent px-2 py-1 text-left hover:border-line"
                          onClick={() => {
                            setTitle(doc.replace(/\.[^.]+$/, ""));
                            setStatus(`\u5df2\u6253\u5f00: ${doc}`);
                          }}
                        >
                          <FileText className="h-4 w-4 text-moss" />
                          <span>{doc}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-2 text-sm">
                {bookChapters.map((chapter, index) => (
                  <button key={chapter.title} className="flex w-full items-start gap-2 border border-line bg-[#fbfaf5] p-2 text-left">
                    <GripVertical className="mt-1 h-4 w-4 text-moss" />
                    <span className="min-w-0">
                      <span className="block font-semibold">{index + 1}. {chapter.title}</span>
                      <span className="block text-xs text-moss">{chapter.part} · {chapter.format} · {chapter.status}</span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="mb-4 border border-line bg-white p-3">
            <div className="mb-2 text-sm font-semibold">{txt.templates}</div>
            <div className="space-y-2">
              {(Object.keys(templateMeta) as TemplateKind[]).map((kind) => {
                const Icon = icons[kind];
                return (
                  <button key={kind} onClick={() => applyTemplate(kind)} className={`flex w-full items-center gap-3 border p-3 text-left ${template === kind ? "border-blue bg-white shadow-sm" : "border-line bg-[#fbfaf5]"}`}>
                    <Icon className="h-5 w-5 text-clay" />
                    <span>
                      <span className="block text-sm font-semibold">{templateMeta[kind].title}</span>
                      <span className="text-xs text-moss">{templateMeta[kind].label}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <label className="mb-3 flex cursor-pointer items-center justify-center gap-2 bg-ink px-4 py-3 text-sm font-semibold text-white">
            <FileUp className="h-4 w-4" />{txt.uploadWord}
            <input className="hidden" type="file" accept=".docx" onChange={(event) => convertWord(event.target.files?.[0])} />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex cursor-pointer items-center justify-center gap-2 border border-line bg-white px-3 py-3 text-sm font-semibold">
              <Upload className="h-4 w-4" />导入文件
              <input className="hidden" type="file" multiple onChange={(event) => importFiles(event.target.files)} />
            </label>
            <label className="flex cursor-pointer items-center justify-center gap-2 border border-line bg-white px-3 py-3 text-sm font-semibold">
              <Folder className="h-4 w-4" />上传文件夹
              <input
                className="hidden"
                type="file"
                multiple
                {...({ webkitdirectory: "", directory: "" } as Record<string, string>)}
                onChange={(event) => importFiles(event.target.files)}
              />
            </label>
          </div>
        </aside>

        <section className="p-4">
          <div className="mb-3 grid grid-cols-[minmax(0,1fr)_auto] gap-3">
            <input className="min-w-0 border border-line bg-white px-3 py-2 text-lg font-semibold" value={title} onChange={(event) => setTitle(event.target.value)} />
            <div className="flex gap-2">
              <button className="border border-line bg-white p-2" title="reset" onClick={() => applyTemplate(template)}><RefreshCcw className="h-5 w-5" /></button>
              <button className="border border-line bg-white p-2" title="copy" onClick={copyLatex}><Copy className="h-5 w-5" /></button>
              <button className="border border-line bg-white p-2" title="download" onClick={downloadTex}><Download className="h-5 w-5" /></button>
              <button className="bg-blue px-4 py-2 text-sm font-semibold text-white" onClick={compilePdf}>
                {workspaceMode === "book" ? txt.compileBook : txt.compilePdf}
              </button>
            </div>
          </div>

          <div className="mb-3 flex flex-wrap gap-2 text-sm">
            {(["markdown", "latex", "word", "pdf", "html"] as const).map((mode) => (
              <button key={mode} onClick={() => setFormatMode(mode)} className={`border px-3 py-2 ${formatMode === mode ? "border-blue bg-white" : "border-line bg-[#fbfaf5]"}`}>
                {mode === "markdown" ? "Markdown" : mode === "latex" ? "LaTeX" : mode === "word" ? "Word" : mode === "pdf" ? "PDF" : "HTML"}
              </button>
            ))}
          </div>

          <div className="mb-3 border border-line bg-white p-3 text-sm text-moss">
            <div className="font-semibold text-ink">{txt.fiveFormatSync} · {txt.canonicalDoc}</div>
            <div>{txt.syncHint}</div>
          </div>

          <div className="mb-3 flex flex-wrap gap-2 text-sm">
            {(["markdown", "richtext", "latex", "source", "preview"] as const).map((mode) => (
              <button key={mode} onClick={() => setActiveEditor(mode)} className={`border px-3 py-2 ${activeEditor === mode ? "border-blue bg-white" : "border-line bg-[#fbfaf5]"}`}>
                {mode === "markdown" ? txt.markdown : mode === "richtext" ? txt.richtext : mode === "latex" ? txt.latex : mode === "source" ? txt.source : txt.preview}
              </button>
            ))}
            <button className="flex items-center gap-2 border border-line bg-white px-3 py-2"><Braces className="h-4 w-4" />{txt.formula}</button>
            <button className="flex items-center gap-2 border border-line bg-white px-3 py-2"><Layers className="h-4 w-4" />{txt.multiFile}</button>
          </div>

          {workspaceMode === "book" && (
            <div className="mb-3 grid grid-cols-4 gap-2 text-sm">
              {[txt.cover, txt.toc, txt.chapters, txt.references].map((item) => <button key={item} className="border border-line bg-white px-3 py-2">{item}</button>)}
            </div>
          )}

          <div className="grid h-[calc(100vh-360px)] min-h-[380px] grid-cols-[minmax(0,1fr)_42%] gap-3">
            {activeEditor === "richtext" ? (
              <div className="studio-rich-canvas h-full overflow-auto border border-line bg-white">
                <RichTextEditor value={richHtml} onChange={updateRichText} variant="canvas" />
              </div>
            ) : activeEditor === "preview" ? (
              <div className="h-full overflow-auto border border-line bg-white p-5">
                <div className="rich-prose" dangerouslySetInnerHTML={{ __html: formatViews.html }} />
              </div>
            ) : (
              <textarea
                className="h-full w-full resize-none border border-line bg-white p-5 font-mono text-sm leading-6 outline-none"
                spellCheck={false}
                value={
                  activeEditor === "markdown"
                    ? formatViews.markdown
                    : activeEditor === "latex"
                      ? formatViews.latex
                      : formatViews[formatMode]
                }
                onChange={(event) => {
                  if (activeEditor === "markdown") {
                    updateChinese(event.target.value);
                    return;
                  }
                  if (activeEditor === "latex") {
                    const nextMarkdown = normalizeToMarkdown(event.target.value, "latex");
                    setCanonicalMarkdown(nextMarkdown);
                    setRichHtml(markdownToHtml(nextMarkdown));
                    setLatex(event.target.value);
                    setEnglishText(translateZhToEn(nextMarkdown));
                    return;
                  }
                  updateFormat(event.target.value);
                }}
              />
            )}
            <div className="h-full overflow-auto border border-line bg-white p-5">
              {pdfUrl ? (
                <iframe className="h-full w-full" src={pdfUrl} title="PDF preview" />
              ) : formatMode === "html" ? (
                <div dangerouslySetInnerHTML={{ __html: formatViews.html }} />
              ) : (
                <div className="flex h-full items-center justify-center p-8 text-center text-sm leading-6 text-moss">
                  {workspaceMode === "book" ? txt.bookHint : txt.pdfHint}
                </div>
              )}
            </div>
          </div>

          <section className="mt-3 border border-line bg-white p-3">
            <div className="mb-2 text-sm font-semibold">{txt.liveTranslation} · {txt.chinese}</div>
            <textarea className="h-24 w-full resize-none border border-line p-3 text-sm leading-6 outline-none" value={canonicalMarkdown} onChange={(event) => updateChinese(event.target.value)} />
          </section>
        </section>

        <aside className="space-y-3 border-l border-line p-4">
          <section className="border border-line bg-white p-4">
            <div className="mb-2 flex items-center justify-between">
              <div className="text-sm font-semibold">{txt.liveTranslation} · {txt.english}</div>
              <span className="border border-line px-2 py-1 text-xs">EN</span>
            </div>
            <textarea
              className="h-72 w-full resize-none border border-line p-3 text-sm leading-6 outline-none"
              value={englishText}
              onChange={(event) => updateEnglish(event.target.value)}
            />
          </section>

          <section className="border border-line bg-white p-4">
            <div className="text-sm font-semibold">{txt.capability}</div>
            <p className="mt-3 text-sm leading-6 text-moss">{status}</p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between border-t border-line pt-2"><dt>{txt.mode}</dt><dd>{workspaceMode === "book" ? txt.bookPublish : txt.singleDoc}</dd></div>
              <div className="flex justify-between border-t border-line pt-2"><dt>Pandoc</dt><dd>{capabilities ? (capabilities.pandoc ? "ready" : "missing") : "checking"}</dd></div>
              <div className="flex justify-between border-t border-line pt-2"><dt>PDF compiler</dt><dd>{capabilities?.compilerMode ?? "checking"}</dd></div>
              <div className="flex justify-between border-t border-line pt-2"><dt>Docker required</dt><dd>{capabilities ? (capabilities.dockerRequired ? "yes" : "no") : "checking"}</dd></div>
            </dl>
          </section>

          <section className="border border-line bg-white p-4">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold"><Download className="h-4 w-4" />{txt.exportPublish}</div>
            <div className="grid grid-cols-5 gap-2 text-xs">{["docx", "pdf", "tex", "md", "html"].map((kind) => <button key={kind} className="border border-line px-2 py-2">{kind}</button>)}</div>
            <div className="mt-3 grid grid-cols-4 gap-1 text-xs">
              {([txt.public, txt.private, txt.password, txt.linkOnly] as const).map((mode) => (
                <button key={mode} onClick={() => setPublishMode(mode)} className={`border px-2 py-2 ${publishMode === mode ? "border-blue bg-[#eef5fb]" : "border-line"}`}>{mode}</button>
              ))}
            </div>
          </section>

          <section className="border border-line bg-white p-4">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold"><Tags className="h-4 w-4" />{txt.tags}</div>
            <div className="flex flex-wrap gap-2 text-xs">{tags.map((tag) => <span key={tag} className="border border-line px-2 py-1">#{tag}</span>)}</div>
          </section>

          <section className="border border-line bg-white p-4">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold"><Link2 className="h-4 w-4" />{txt.backlinks}</div>
            <div className="space-y-1 text-sm text-moss">{backlinks.map((item) => <div key={item}>[[{item}]]</div>)}</div>
          </section>

          <section className="border border-line bg-white p-4">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold"><Network className="h-4 w-4" />{txt.graph}</div>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">{graphNodes.map((node) => <span key={node} className="border border-line px-2 py-2">{node}</span>)}</div>
          </section>

          <section className="grid grid-cols-2 gap-2 text-xs">
            <div className="border border-line bg-white p-3"><History className="mb-2 h-4 w-4" />{txt.version}</div>
            <div className="border border-line bg-white p-3"><Users className="mb-2 h-4 w-4" />{txt.collaboration}</div>
            <div className="border border-line bg-white p-3"><Cloud className="mb-2 h-4 w-4" />{txt.sync}</div>
            <div className="border border-line bg-white p-3"><GitBranch className="mb-2 h-4 w-4" />{txt.yjs}</div>
            <div className="border border-line bg-white p-3"><Lock className="mb-2 h-4 w-4" />{txt.acl}</div>
            <div className="border border-line bg-white p-3"><ShieldCheck className="mb-2 h-4 w-4" />{txt.audit}</div>
          </section>
        </aside>
      </div>
    </main>
  );
}
