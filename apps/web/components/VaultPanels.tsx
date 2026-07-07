"use client";

import type { VaultDocument } from "@/lib/api";
import { FileText, Hash, Link2 } from "lucide-react";

export function FileTree({ docs, selectedId, onSelect }: { docs: VaultDocument[]; selectedId?: string; onSelect: (doc: VaultDocument) => void }) {
  return (
    <nav className="space-y-1">
      {docs.map((doc) => (
        <button
          key={doc.id}
          onClick={() => onSelect(doc)}
          className={`flex w-full items-center gap-2 border px-3 py-2 text-left text-sm ${selectedId === doc.id ? "border-blue bg-white" : "border-transparent hover:border-line"}`}
        >
          <FileText className="h-4 w-4 text-moss" />
          <span className="truncate">{doc.title}</span>
        </button>
      ))}
    </nav>
  );
}

export function KnowledgePanel({ doc, graph }: { doc?: VaultDocument; graph?: { nodes: unknown[]; edges: unknown[] } }) {
  return (
    <aside className="space-y-4 text-sm">
      <section className="border border-line bg-white p-4">
        <div className="mb-3 flex items-center gap-2 font-medium"><Hash className="h-4 w-4" />标签</div>
        <div className="flex flex-wrap gap-2">
          {(doc?.tags?.length ? doc.tags : ["draft"]).map((tag) => <span className="border border-line px-2 py-1" key={tag}>#{tag}</span>)}
        </div>
      </section>
      <section className="border border-line bg-white p-4">
        <div className="mb-3 flex items-center gap-2 font-medium"><Link2 className="h-4 w-4" />双链与图谱</div>
        <p>节点 {graph?.nodes.length ?? 0}，连线 {graph?.edges.length ?? 0}</p>
        <p className="mt-2 text-moss">使用 [[文档标题]] 创建双链，保存后自动生成反向链接和图谱边。</p>
      </section>
    </aside>
  );
}
