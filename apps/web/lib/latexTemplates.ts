export type TemplateKind = "official" | "academic" | "manuscript";

export const templateMeta: Record<TemplateKind, { title: string; label: string }> = {
  official: { title: "\u516c\u6587\u6a21\u677f", label: "\u901a\u77e5\u3001\u8bf7\u793a\u3001\u62a5\u544a\u3001\u51fd" },
  academic: { title: "\u8bba\u6587\u6a21\u677f", label: "\u6458\u8981\u3001\u7ae0\u8282\u3001\u53c2\u8003\u6587\u732e" },
  manuscript: { title: "\u4e66\u7a3f\u6a21\u677f", label: "\u76ee\u5f55\u3001\u524d\u8a00\u3001\u7ae0\u8282" },
};

export function escapeLatex(value: string): string {
  const replacements: Record<string, string> = {
    "\\": "\\textbackslash{}",
    "&": "\\&",
    "%": "\\%",
    "$": "\\$",
    "#": "\\#",
    "_": "\\_",
    "{": "\\{",
    "}": "\\}",
  };
  return value
    .split("")
    .map((char) => replacements[char] ?? char)
    .join("");
}

export function wrapLatex(body: string, title: string, template: TemplateKind): string {
  const safeTitle = escapeLatex(title || templateMeta[template].title);
  if (template === "academic") {
    return `\\documentclass[UTF8,zihao=-4]{ctexart}
\\usepackage[a4paper,margin=2.5cm]{geometry}
\\usepackage{hyperref}
\\usepackage{amsmath}
\\usepackage{longtable,booktabs,array}
\\title{${safeTitle}}
\\author{\u4f5c\u8005\u59d3\u540d}
\\date{\\today}
\\begin{document}
\\maketitle

\\begin{abstract}
\u8bf7\u5728\u8fd9\u91cc\u8865\u5145\u6458\u8981\u3002
\\end{abstract}

\\textbf{\u5173\u952e\u8bcd\uff1a} \u5199\u4f5c\u5e73\u53f0\uff1bLaTeX\uff1b\u77e5\u8bc6\u7ba1\u7406\uff1b\u53d1\u5e03\u7cfb\u7edf

${body || "\\section{\u5f15\u8a00}\n\u8fd9\u91cc\u5f00\u59cb\u6b63\u6587\u3002"}

\\end{document}
`;
  }
  if (template === "manuscript") {
    return `\\documentclass[UTF8,zihao=-4,openany]{ctexbook}
\\usepackage[a4paper,margin=2.8cm]{geometry}
\\usepackage{hyperref}
\\usepackage{longtable,booktabs,array}
\\title{${safeTitle}}
\\author{\u4f5c\u8005}
\\date{\\today}
\\begin{document}
\\frontmatter
\\maketitle
\\tableofcontents

\\chapter{\u524d\u8a00}
\u8fd9\u91cc\u5199\u524d\u8a00\u3002

\\mainmatter

${body || "\\chapter{\u7b2c\u4e00\u7ae0}\n\u8fd9\u91cc\u5f00\u59cb\u6b63\u6587\u3002"}

\\end{document}
`;
  }
  return `\\documentclass[UTF8,zihao=-4]{ctexart}
\\usepackage[a4paper,top=3.7cm,bottom=3.5cm,left=2.8cm,right=2.6cm]{geometry}
\\usepackage{setspace}
\\usepackage{hyperref}
\\usepackage{longtable,booktabs,array}
\\setstretch{1.5}
\\pagestyle{plain}
\\title{\\heiti\\zihao{2} ${safeTitle}}
\\author{}
\\date{}
\\begin{document}
\\maketitle
\\vspace{-1.5em}

${body || "\u5404\u90e8\u95e8\uff1a\n\n\u8fd9\u91cc\u5f00\u59cb\u64b0\u5199\u516c\u6587\u6b63\u6587\u3002\n\n\\vspace{2em}\n\\hfill \u53d1\u6587\u5355\u4f4d\n\n\\hfill \\today"}

\\end{document}
`;
}

export function starterTemplate(template: TemplateKind): string {
  return wrapLatex("", templateMeta[template].title, template);
}

