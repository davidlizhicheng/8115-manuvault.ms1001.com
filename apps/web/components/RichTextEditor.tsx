"use client";

import { useEffect, useMemo, useState } from "react";
import type React from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  CheckSquare,
  Code2,
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Pilcrow,
  Quote,
  Redo2,
  Strikethrough,
  Table2,
  Underline as UnderlineIcon,
  Undo2,
  Unlink,
} from "lucide-react";
import { BubbleMenu, EditorContent, type Editor, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import Link from "@tiptap/extension-link";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import Image from "@tiptap/extension-image";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import Table from "@tiptap/extension-table";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";
import TableRow from "@tiptap/extension-table-row";
import Highlight from "@tiptap/extension-highlight";

type SlashItem = {
  id: string;
  title: string;
  hint: string;
  icon: typeof Pilcrow;
  keywords: string;
  action: (editor: Editor) => void;
};

const slashItems: SlashItem[] = [
  { id: "paragraph", title: "正文", hint: "普通文本块", icon: Pilcrow, keywords: "text paragraph p 正文 段落", action: (editor) => editor.chain().focus().setParagraph().run() },
  { id: "h1", title: "一级标题", hint: "章节大标题", icon: Heading1, keywords: "heading h1 title 标题", action: (editor) => editor.chain().focus().toggleHeading({ level: 1 }).run() },
  { id: "h2", title: "二级标题", hint: "小节标题", icon: Heading2, keywords: "heading h2 subtitle 标题", action: (editor) => editor.chain().focus().toggleHeading({ level: 2 }).run() },
  { id: "h3", title: "三级标题", hint: "段内小标题", icon: Heading3, keywords: "heading h3 标题", action: (editor) => editor.chain().focus().toggleHeading({ level: 3 }).run() },
  { id: "bullet", title: "项目符号列表", hint: "无序清单", icon: List, keywords: "bullet list ul 列表 清单", action: (editor) => editor.chain().focus().toggleBulletList().run() },
  { id: "ordered", title: "编号列表", hint: "有序步骤", icon: ListOrdered, keywords: "ordered numbered list ol 编号 列表", action: (editor) => editor.chain().focus().toggleOrderedList().run() },
  { id: "task", title: "任务清单", hint: "可勾选事项", icon: CheckSquare, keywords: "todo task checkbox checklist 任务 待办", action: (editor) => editor.chain().focus().toggleTaskList().run() },
  { id: "quote", title: "引用", hint: "强调摘录", icon: Quote, keywords: "quote blockquote 引用", action: (editor) => editor.chain().focus().toggleBlockquote().run() },
  { id: "code", title: "代码块", hint: "保留格式文本", icon: Code2, keywords: "code pre 代码", action: (editor) => editor.chain().focus().toggleCodeBlock().run() },
  { id: "rule", title: "分割线", hint: "分隔章节", icon: Minus, keywords: "divider rule hr 分割线", action: (editor) => editor.chain().focus().setHorizontalRule().run() },
  { id: "table", title: "表格", hint: "3 x 3 表格", icon: Table2, keywords: "table 表格", action: (editor) => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run() },
  { id: "image", title: "图片", hint: "粘贴图片或输入 URL", icon: ImageIcon, keywords: "image photo 图片", action: (editor) => {
    const url = window.prompt("图片 URL");
    if (url) editor.chain().focus().setImage({ src: url }).run();
  } },
];

function IconButton({
  active,
  disabled,
  label,
  onClick,
  children,
}: {
  active?: boolean;
  disabled?: boolean;
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className={`rich-toolbar-button ${active ? "is-active" : ""}`}
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function getSlashState(editor: Editor | null) {
  if (!editor) return null;
  const { state, view } = editor;
  const { $from, empty } = state.selection;
  if (!empty) return null;

  const textBefore = $from.parent.textBetween(0, $from.parentOffset, "\n", "\0");
  const slashIndex = textBefore.lastIndexOf("/");
  if (slashIndex < 0) return null;

  const query = textBefore.slice(slashIndex + 1);
  if (/\s/.test(query)) return null;

  const from = $from.start() + slashIndex;
  const coords = view.coordsAtPos($from.pos);
  return { query, range: { from, to: $from.pos }, coords };
}

function isHtmlish(value: string) {
  return /<\/?[a-z][\s\S]*>/i.test(value);
}

export function RichTextEditor({
  value,
  onChange,
  variant = "toolbar",
}: {
  value: string;
  onChange: (value: string) => void;
  variant?: "toolbar" | "canvas";
}) {
  const [slash, setSlash] = useState<ReturnType<typeof getSlashState>>(null);
  const [selectedSlashIndex, setSelectedSlashIndex] = useState(0);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Placeholder.configure({
        placeholder: ({ node }) => {
          if (node.type.name === "heading") return "标题";
          return "输入 / 插入块，或直接开始写作";
        },
      }),
      Link.configure({
        autolink: true,
        openOnClick: false,
        HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" },
      }),
      Underline,
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Image.configure({ allowBase64: true }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    content: value ? (isHtmlish(value) ? value : value.replace(/\n/g, "<br />")) : "<p></p>",
    editorProps: {
      attributes: {
        class: "rich-prose",
        spellcheck: "true",
      },
      handlePaste(view, event) {
        const files = Array.from(event.clipboardData?.files ?? []);
        const image = files.find((file) => file.type.startsWith("image/"));
        if (!image) return false;

        const reader = new FileReader();
        reader.onload = () => {
          const src = String(reader.result ?? "");
          const node = view.state.schema.nodes.image.create({ src });
          view.dispatch(view.state.tr.replaceSelectionWith(node).scrollIntoView());
        };
        reader.readAsDataURL(image);
        return true;
      },
    },
    onSelectionUpdate: ({ editor }) => {
      setSlash(getSlashState(editor));
      setSelectedSlashIndex(0);
    },
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
      setSlash(getSlashState(editor));
      setSelectedSlashIndex(0);
    },
  });

  useEffect(() => {
    if (!editor) return;
    const next = value ? (isHtmlish(value) ? value : value.replace(/\n/g, "<br />")) : "<p></p>";
    if (next !== editor.getHTML()) editor.commands.setContent(next, false);
  }, [editor, value]);

  const filteredSlashItems = useMemo(() => {
    const query = slash?.query.toLowerCase() ?? "";
    if (!query) return slashItems;
    return slashItems.filter((item) => `${item.title} ${item.hint} ${item.keywords}`.toLowerCase().includes(query));
  }, [slash?.query]);

  function runSlashCommand(item: SlashItem) {
    if (!editor || !slash) return;
    editor.chain().focus().deleteRange(slash.range).run();
    item.action(editor);
    setSlash(null);
  }

  function setLink() {
    if (!editor) return;
    const previousUrl = editor.getAttributes("link").href;
    const url = window.prompt("链接 URL", previousUrl ?? "");
    if (url === null) return;
    if (url === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  }

  function addImage() {
    if (!editor) return;
    const url = window.prompt("图片 URL");
    if (url) editor.chain().focus().setImage({ src: url }).run();
  }

  return (
    <div
      className={`rich-editor border border-line bg-white ${variant === "canvas" ? "rich-editor-canvas" : ""}`}
      onKeyDownCapture={(event) => {
        if (!slash || filteredSlashItems.length === 0) return;
        if (event.key === "ArrowDown") {
          event.preventDefault();
          setSelectedSlashIndex((index) => (index + 1) % filteredSlashItems.length);
        }
        if (event.key === "ArrowUp") {
          event.preventDefault();
          setSelectedSlashIndex((index) => (index - 1 + filteredSlashItems.length) % filteredSlashItems.length);
        }
        if (event.key === "Enter" || event.key === "Tab") {
          event.preventDefault();
          runSlashCommand(filteredSlashItems[selectedSlashIndex]);
        }
        if (event.key === "Escape") {
          event.preventDefault();
          setSlash(null);
        }
      }}
    >
      {variant === "toolbar" && <div className="rich-toolbar flex flex-wrap items-center gap-1 border-b border-line p-2">
        <IconButton label="撤销" disabled={!editor?.can().undo()} onClick={() => editor?.chain().focus().undo().run()}><Undo2 className="h-4 w-4" /></IconButton>
        <IconButton label="重做" disabled={!editor?.can().redo()} onClick={() => editor?.chain().focus().redo().run()}><Redo2 className="h-4 w-4" /></IconButton>
        <span className="rich-toolbar-separator" />
        <IconButton label="一级标题" active={editor?.isActive("heading", { level: 1 })} onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}><Heading1 className="h-4 w-4" /></IconButton>
        <IconButton label="二级标题" active={editor?.isActive("heading", { level: 2 })} onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}><Heading2 className="h-4 w-4" /></IconButton>
        <IconButton label="三级标题" active={editor?.isActive("heading", { level: 3 })} onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}><Heading3 className="h-4 w-4" /></IconButton>
        <IconButton label="正文" active={editor?.isActive("paragraph")} onClick={() => editor?.chain().focus().setParagraph().run()}><Pilcrow className="h-4 w-4" /></IconButton>
        <span className="rich-toolbar-separator" />
        <IconButton label="加粗" active={editor?.isActive("bold")} onClick={() => editor?.chain().focus().toggleBold().run()}><Bold className="h-4 w-4" /></IconButton>
        <IconButton label="斜体" active={editor?.isActive("italic")} onClick={() => editor?.chain().focus().toggleItalic().run()}><Italic className="h-4 w-4" /></IconButton>
        <IconButton label="下划线" active={editor?.isActive("underline")} onClick={() => editor?.chain().focus().toggleUnderline().run()}><UnderlineIcon className="h-4 w-4" /></IconButton>
        <IconButton label="删除线" active={editor?.isActive("strike")} onClick={() => editor?.chain().focus().toggleStrike().run()}><Strikethrough className="h-4 w-4" /></IconButton>
        <IconButton label="高亮" active={editor?.isActive("highlight")} onClick={() => editor?.chain().focus().toggleHighlight({ color: "#fff2a8" }).run()}><Highlighter className="h-4 w-4" /></IconButton>
        <IconButton label="代码" active={editor?.isActive("code")} onClick={() => editor?.chain().focus().toggleCode().run()}><Code2 className="h-4 w-4" /></IconButton>
        <span className="rich-toolbar-separator" />
        <IconButton label="项目符号列表" active={editor?.isActive("bulletList")} onClick={() => editor?.chain().focus().toggleBulletList().run()}><List className="h-4 w-4" /></IconButton>
        <IconButton label="编号列表" active={editor?.isActive("orderedList")} onClick={() => editor?.chain().focus().toggleOrderedList().run()}><ListOrdered className="h-4 w-4" /></IconButton>
        <IconButton label="任务清单" active={editor?.isActive("taskList")} onClick={() => editor?.chain().focus().toggleTaskList().run()}><CheckSquare className="h-4 w-4" /></IconButton>
        <IconButton label="引用" active={editor?.isActive("blockquote")} onClick={() => editor?.chain().focus().toggleBlockquote().run()}><Quote className="h-4 w-4" /></IconButton>
        <IconButton label="分割线" onClick={() => editor?.chain().focus().setHorizontalRule().run()}><Minus className="h-4 w-4" /></IconButton>
        <span className="rich-toolbar-separator" />
        <IconButton label="左对齐" active={editor?.isActive({ textAlign: "left" })} onClick={() => editor?.chain().focus().setTextAlign("left").run()}><AlignLeft className="h-4 w-4" /></IconButton>
        <IconButton label="居中" active={editor?.isActive({ textAlign: "center" })} onClick={() => editor?.chain().focus().setTextAlign("center").run()}><AlignCenter className="h-4 w-4" /></IconButton>
        <IconButton label="右对齐" active={editor?.isActive({ textAlign: "right" })} onClick={() => editor?.chain().focus().setTextAlign("right").run()}><AlignRight className="h-4 w-4" /></IconButton>
        <span className="rich-toolbar-separator" />
        <IconButton label="链接" active={editor?.isActive("link")} onClick={setLink}><Link2 className="h-4 w-4" /></IconButton>
        <IconButton label="取消链接" disabled={!editor?.isActive("link")} onClick={() => editor?.chain().focus().unsetLink().run()}><Unlink className="h-4 w-4" /></IconButton>
        <IconButton label="图片" onClick={addImage}><ImageIcon className="h-4 w-4" /></IconButton>
        <IconButton label="表格" onClick={() => editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}><Table2 className="h-4 w-4" /></IconButton>
      </div>}

      {editor && (
        <BubbleMenu editor={editor} tippyOptions={{ duration: 120, placement: "top" }} className="rich-bubble-menu">
          <IconButton label="加粗" active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}><Bold className="h-4 w-4" /></IconButton>
          <IconButton label="斜体" active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic className="h-4 w-4" /></IconButton>
          <IconButton label="下划线" active={editor.isActive("underline")} onClick={() => editor.chain().focus().toggleUnderline().run()}><UnderlineIcon className="h-4 w-4" /></IconButton>
          <IconButton label="链接" active={editor.isActive("link")} onClick={setLink}><Link2 className="h-4 w-4" /></IconButton>
          <IconButton label="高亮" active={editor.isActive("highlight")} onClick={() => editor.chain().focus().toggleHighlight({ color: "#fff2a8" }).run()}><Highlighter className="h-4 w-4" /></IconButton>
        </BubbleMenu>
      )}

      <div className="relative">
        <EditorContent editor={editor} className="rich-editor-content p-5" />
        {slash && filteredSlashItems.length > 0 && (
          <div
            className="rich-slash-menu"
            style={{
              left: slash.coords.left,
              top: slash.coords.bottom + 8,
            }}
          >
            {filteredSlashItems.map((item, index) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`rich-slash-item ${index === selectedSlashIndex ? "is-selected" : ""}`}
                  onMouseDown={(event) => {
                    event.preventDefault();
                    runSlashCommand(item);
                  }}
                >
                  <span className="rich-slash-icon"><Icon className="h-4 w-4" /></span>
                  <span className="min-w-0 text-left">
                    <span className="block text-sm font-medium text-ink">{item.title}</span>
                    <span className="block truncate text-xs text-moss">{item.hint}</span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
