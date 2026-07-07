# ManuVault Templates

The MVP stores templates as document creation presets. The first UI exposes Markdown and LaTeX starters, while these structures define the next presets to wire into the project/document API.

## Academic Paper

- Format: LaTeX
- Engine: XeLaTeX
- Sections: title, abstract, keywords, introduction, method, experiment, conclusion, references
- Export: tex, pdf, docx through Pandoc when suitable

## Official Document

- Format: rich text or Markdown
- Sections: title, issuing body, document number, body, appendix, date
- Export: docx and pdf

## Manuscript

- Format: Markdown
- Structure: book project, chapters as child documents, tags for draft/revision/final
- Export: md, docx, pdf, html

## Future Implementation

Templates should become rows in a `templates` table with owner/global scope, format, content, metadata, and preview image. Creating a document from a template should snapshot the template content into a normal document so edits never mutate the source template.
