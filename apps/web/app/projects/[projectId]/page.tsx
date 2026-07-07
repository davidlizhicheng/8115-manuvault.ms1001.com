"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BookMarked,
  Download,
  FilePlus2,
  FileUp,
  GraduationCap,
  Landmark,
  LogOut,
  Play,
  Save,
  Send,
} from "lucide-react";
import { api, artifactUrl, clearToken, type DocumentFormat, type Project, type VaultDocument } from "@/lib/api";
import { SourceEditor } from "@/components/SourceEditor";
import { RichTextEditor } from "@/components/RichTextEditor";
import { FileTree, KnowledgePanel } from "@/components/VaultPanels";

type CompileResult = { artifact_id: string; download_url: string; byte_size: number };
type WordImportResult = { document_id: string; title: string; latex: string };
type TemplateKind = "official" | "academic" | "manuscript";

const templates: Record<TemplateKind, { title: string; icon: typeof Landmark; label: string; source: string }> = {
  official: {
    title: "公文模板",
    icon: Landmark,
    label: "红头/通知/请示/报告",
    source: `\\documentclass[UTF8,zihao=-4]{ctexart}
\\usepackage[a4paper,top=3.7cm,bottom=3.5cm,left=2.8cm,right=2.6cm]{geometry}
\\usepackage{setspace}
\\usepackage{hyperref}
\\setstretch{1.5}
\\pagestyle{plain}
\\title{\\heiti\\zihao{2} 关于推进 ManuVault 写作平台试运行的通知}
\\author{}
\\date{}
\\begin{document}
\\maketitle
\\vspace{-1.5em}

各部门：

为提升文稿起草、审阅、发布和归档效率，现就 ManuVault 写作平台试运行有关事项通知如下。

\\section*{一、试运行范围}
面向公文、论文、书稿和知识库文档开展模板化写作、Word 转 LaTeX、PDF 编译和网页发布。

\\section*{二、工作要求}
请各部门按照统一模板整理材料，确保标题、正文、附件和发布权限准确无误。

特此通知。

\\vspace{2em}
\\hfill ManuVault 项目组

\\hfill \\today
\\end{document}
`,
  },
  academic: {
    title: "论文模板",
    icon: GraduationCap,
    label: "摘要/章节/参考文献",
    source: `\\documentclass[UTF8,zihao=-4]{ctexart}
\\usepackage[a4paper,margin=2.5cm]{geometry}
\\usepackage{hyperref}
\\usepackage{amsmath}
\\usepackage{longtable,booktabs,array}
\\title{ManuVault 学术论文模板}
\\author{作者姓名}
\\date{\\today}
\\begin{document}
\\maketitle

\\begin{abstract}
这里撰写摘要，说明研究问题、方法、结果和贡献。
\\end{abstract}

\\textbf{关键词：} 写作平台；LaTeX；知识管理；发布系统

\\section{引言}
这里说明研究背景和问题定义。

\\section{方法}
这里描述系统设计、数据流程和实验方法。

\\section{结果}
这里放置结果分析。

\\section{结论}
这里总结贡献和后续工作。

\\end{document}
`,
  },
  manuscript: {
    title: "书稿模板",
    icon: BookMarked,
    label: "目录/章节/前言",
    source: `\\documentclass[UTF8,zihao=-4,openany]{ctexbook}
\\usepackage[a4paper,margin=2.8cm]{geometry}
\\usepackage{hyperref}
\\title{ManuVault 书稿模板}
\\author{作者}
\\date{\\today}
\\begin{document}
\\frontmatter
\\maketitle
\\tableofcontents

\\chapter{前言}
这里写前言。

\\mainmatter
\\chapter{第一章}
这里开始正文。

\\chapter{第二章}
继续书稿内容。

\\end{document}
`,
  },
};

export default function ProjectWorkspace({ params }: { params: { projectId: string } }) {
  const [project, setProject] = useState<Project | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [docs, setDocs] = useState<VaultDocument[]>([]);
  const [selected, setSelected] = useState<VaultDocument | null>(null);
  const [mode, setMode] = useState<DocumentFormat>("markdown");
  const [content, setContent] = useState("");
  const [title, setTitle] = useState("");
  const [status, setStatus] = useState("");
  const [pdfUrl, setPdfUrl] = useState("");
  const [graph, setGraph] = useState<{ nodes: unknown[]; edges: unknown[] }>();
  const [wordTemplate, setWordTemplate] = useState<TemplateKind>("official");

  const isNewProject = params.projectId === "new";
  const editorLanguage = useMemo(() => (mode === "latex" ? "latex" : mode === "html" ? "html" : "markdown"), [mode]);

  useEffect(() => {
    void bootstrap();
  }, []);

  async function bootstrap() {
    try {
      const list = await api<Project[]>("/projects");
      setProjects(list);
      if (isNewProject) {
        const first = list[0] ?? await api<Project>("/projects", {
          method: "POST",
          body: JSON.stringify({ name: "默认写作库", description: "ManuVault MVP 工作区" })
        });
        window.history.replaceState(null, "", `/projects/${first.id}`);
        await loadProject(first.id);
      } else {
        await loadProject(params.projectId);
      }
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "加载失败，请重新登录");
    }
  }

  async function loadProject(projectId: string) {
    const current = await api<Project>(`/projects/${projectId}`);
    const documents = await api<VaultDocument[]>(`/projects/${projectId}/documents`);
    setProject(current);
    setDocs(documents);
    if (documents[0]) await openDoc(documents[0]);
  }

  async function openDoc(doc: VaultDocument) {
    const detail = await api<VaultDocument>(`/documents/${doc.id}`);
    setSelected(detail);
    setTitle(detail.title);
    setMode(detail.format);
    setContent(detail.content);
    setPdfUrl("");
    const nextGraph = await api<{ nodes: unknown[]; edges: unknown[] }>(`/documents/${doc.id}/graph`);
    setGraph(nextGraph);
  }

  async function createProject() {
    const next = await api<Project>("/projects", { method: "POST", body: JSON.stringify({ name: "新项目", description: "" }) });
    window.location.href = `/projects/${next.id}`;
  }

  async function createDocument(nextMode: DocumentFormat = "markdown") {
    if (!project) return;
    const template = nextMode === "latex" ? templates.official.source : "# 新文档\n\n从这里开始写。\n";
    const doc = await api<VaultDocument>(`/projects/${project.id}/documents`, {
      method: "POST",
      body: JSON.stringify({ title: nextMode === "latex" ? "LaTeX 示例" : "新文档", format: nextMode, content: template, tags: ["draft"] })
    });
    setDocs((items) => [doc, ...items]);
    await openDoc(doc);
  }

  async function saveDocument() {
    if (!selected) return;
    const doc = await api<VaultDocument>(`/documents/${selected.id}`, {
      method: "PATCH",
      body: JSON.stringify({ title, content, format: mode })
    });
    setSelected(doc);
    setDocs((items) => items.map((item) => (item.id === doc.id ? doc : item)));
    setStatus("已保存");
  }

  async function compileLatex() {
    setStatus("正在编译 LaTeX");
    const result = await api<CompileResult>("/latex/compile", {
      method: "POST",
      body: JSON.stringify({ document_id: selected?.id, source: content })
    });
    setPdfUrl(artifactUrl(result.download_url));
    setStatus(`PDF 已生成：${Math.round(result.byte_size / 1024)} KB`);
  }

  async function applyTemplate(kind: TemplateKind) {
    setWordTemplate(kind);
    setMode("latex");
    setTitle(templates[kind].title);
    setContent(templates[kind].source);
    setPdfUrl("");
    setStatus(`已套用${templates[kind].title}`);
  }

  async function exportKind(kind: "docx" | "pdf" | "tex" | "md") {
    if (!selected) return;
    const result = await api<CompileResult>(`/documents/${selected.id}/export/${kind}`, { method: "POST" });
    window.open(artifactUrl(result.download_url), "_blank");
  }

  async function importDocx(file?: File) {
    if (!project || !file) return;
    setStatus(`正在把 ${file.name} 转成 LaTeX`);
    const form = new FormData();
    form.append("file", file);
    form.append("template", wordTemplate);
    const result = await api<WordImportResult>(`/projects/${project.id}/import/docx-latex`, { method: "POST", body: form });
    await loadProject(project.id);
    const imported = await api<VaultDocument>(`/documents/${result.document_id}`);
    await openDoc(imported);
    setStatus("Word 已转换为可编译 LaTeX，下一步可直接编译 PDF");
  }

  async function publish() {
    if (!selected) return;
    const result = await api<{ slug: string }>(`/documents/${selected.id}/publish`, {
      method: "POST",
      body: JSON.stringify({ visibility: "link" })
    });
    setStatus(`已发布：/publish/${result.slug}`);
  }

  return (
    <main className="grid min-h-screen grid-cols-[300px_minmax(0,1fr)_320px] bg-paper text-ink">
      <aside className="border-r border-line bg-[#eee8d7] p-4">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold">ManuVault</h1>
            <p className="text-xs text-moss">{project?.name ?? "加载中"}</p>
          </div>
          <button title="退出" onClick={() => { clearToken(); window.location.href = "/login"; }}><LogOut className="h-5 w-5" /></button>
        </div>
        <div className="mb-4 grid grid-cols-2 gap-2">
          <button className="border border-line bg-white px-2 py-2 text-sm" onClick={createProject}>新项目</button>
          <button className="border border-line bg-white px-2 py-2 text-sm" onClick={() => createDocument("markdown")}>新文档</button>
        </div>
        <div className="mb-4 border border-line bg-white p-3">
          <div className="mb-2 text-sm font-semibold">模板</div>
          <div className="space-y-2">
            {(Object.keys(templates) as TemplateKind[]).map((kind) => {
              const Icon = templates[kind].icon;
              return (
                <button
                  key={kind}
                  className={`flex w-full items-center gap-2 border px-3 py-2 text-left text-sm ${wordTemplate === kind ? "border-blue bg-[#eef5fb]" : "border-line bg-white"}`}
                  onClick={() => applyTemplate(kind)}
                >
                  <Icon className="h-4 w-4 text-clay" />
                  <span className="min-w-0">
                    <span className="block font-medium">{templates[kind].title}</span>
                    <span className="block truncate text-xs text-moss">{templates[kind].label}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <select className="mb-4 w-full border border-line bg-white px-2 py-2 text-sm" value={project?.id ?? ""} onChange={(e) => window.location.href = `/projects/${e.target.value}`}>
          {projects.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
        </select>
        <FileTree docs={docs} selectedId={selected?.id} onSelect={openDoc} />
      </aside>

      <section className="p-5">
        <div className="mb-4 border border-line bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-clay">Word 转 LaTeX 工作流</div>
              <div className="text-sm text-moss">选择模板，上传 docx，生成 XeLaTeX 源码，再一键编译 PDF。</div>
            </div>
            <label className="flex cursor-pointer items-center gap-2 bg-ink px-4 py-2 text-sm font-medium text-white" title="Word 转 LaTeX">
              <FileUp className="h-4 w-4" />
              上传 Word 生成 LaTeX
              <input className="hidden" type="file" accept=".docx" onChange={(e) => importDocx(e.target.files?.[0])} />
            </label>
          </div>
        </div>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <input className="min-w-[260px] flex-1 border border-line bg-white px-3 py-2 text-lg font-semibold" value={title} onChange={(e) => setTitle(e.target.value)} />
          <select className="border border-line bg-white px-3 py-2" value={mode} onChange={(e) => setMode(e.target.value as DocumentFormat)}>
            <option value="markdown">Markdown</option>
            <option value="richtext">富文本</option>
            <option value="latex">LaTeX</option>
            <option value="html">HTML</option>
          </select>
          <button className="border border-line bg-white p-2" title="保存" onClick={saveDocument}><Save className="h-5 w-5" /></button>
          <button className="border border-line bg-white p-2" title="新建 LaTeX" onClick={() => createDocument("latex")}><FilePlus2 className="h-5 w-5" /></button>
          <button className="border border-line bg-white p-2" title="发布" onClick={publish}><Send className="h-5 w-5" /></button>
        </div>

        {mode === "richtext" ? (
          <RichTextEditor value={content} onChange={setContent} />
        ) : mode === "markdown" ? (
          <div className="editor-pane"><textarea className="w-full border border-line bg-white p-5 leading-7 outline-none" value={content} onChange={(e) => setContent(e.target.value)} /></div>
        ) : (
          <SourceEditor language={editorLanguage} value={content} onChange={setContent} />
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button className="flex items-center gap-2 bg-blue px-3 py-2 text-white" onClick={compileLatex}><Play className="h-4 w-4" />编译 PDF</button>
          {(["docx", "pdf", "tex", "md"] as const).map((kind) => (
            <button key={kind} className="flex items-center gap-2 border border-line bg-white px-3 py-2" onClick={() => exportKind(kind)}><Download className="h-4 w-4" />{kind}</button>
          ))}
          <span className="text-sm text-moss">{status}</span>
        </div>
        {pdfUrl && <iframe className="mt-4 h-[620px] w-full border border-line bg-white" src={pdfUrl} title="PDF preview" />}
      </section>

      <section className="border-l border-line p-4">
        <KnowledgePanel doc={selected ?? undefined} graph={graph} />
      </section>
    </main>
  );
}
