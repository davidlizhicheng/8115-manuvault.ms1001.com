"use client";

import dynamic from "next/dynamic";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), { ssr: false });

export function SourceEditor({ language, value, onChange }: { language: string; value: string; onChange: (value: string) => void }) {
  return (
    <div className="monaco-shell border border-line bg-white">
      <MonacoEditor
        height="520px"
        language={language}
        value={value}
        theme="vs"
        options={{ minimap: { enabled: false }, fontSize: 14, wordWrap: "on", automaticLayout: true }}
        onChange={(next) => onChange(next ?? "")}
      />
    </div>
  );
}
