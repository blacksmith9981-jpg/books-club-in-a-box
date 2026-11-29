/**
 * Builds the SRS from SRS_Books_Club_in_a_Box.md:
 *   - SRS_Books_Club_in_a_Box.docx (Word, editable)
 *   - SRS_Books_Club_in_a_Box.html (styled; printed to PDF with Microsoft Edge by build-pdf.ps1)
 * Team roles are filled in from roles.json.   Run:  npm install  then  npm run build
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { marked } from 'marked'
import {
  AlignmentType, BorderStyle, Document, ExternalHyperlink, Footer, Header, HeadingLevel, ImageRun, LevelFormat,
  Packer, PageBreak, PageNumber, Paragraph, ShadingType, Table, TableCell, TableOfContents, TableRow, TextRun, WidthType,
} from 'docx'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const NAME = 'SRS_Books_Club_in_a_Box'
const roles = JSON.parse(fs.readFileSync(path.join(here, 'roles.json'), 'utf8'))
let markdown = fs.readFileSync(path.join(root, `${NAME}.md`), 'utf8').replace(/\r\n/g, '\n')
for (const [key, value] of Object.entries(roles)) markdown = markdown.replaceAll(key, value)
const leftover = markdown.match(/ROLE_[A-Z]+/g)
if (leftover) throw new Error('Missing roles in roles.json: ' + [...new Set(leftover)].join(', '))

const tokens = marked.lexer(markdown)

/* ----------------------------- HTML (for PDF) ----------------------------- */
function slug(text) { return text.toLowerCase().replace(/<[^>]+>/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') }
const toc = tokens.filter(t => t.type === 'heading' && (t.depth === 1 || t.depth === 2) && !/^Software Requirements Specification/.test(t.text) && t.text !== 'Books Club in a Box')
const renderer = new marked.Renderer()
renderer.heading = function ({ tokens: inline, depth, text }) {
  return `<h${depth} id="${slug(text)}">${this.parser.parseInline(inline)}</h${depth}>\n`
}
renderer.image = ({ href, text }) => `<figure><img src="${href}" alt="${text}"><figcaption>${text}</figcaption></figure>`
let body = marked.parser(tokens, { renderer })
// Cover page = everything before "Document Control"; table of contents after Document Control.
const split = body.indexOf('<h2 id="document-control">')
const cover = body.slice(0, split)
let rest = body.slice(split)
const tocHtml = '<nav class="toc"><h2>Contents</h2><ol>' + toc.filter(t => t.text !== 'Document Control').map(t =>
  `<li class="toc-${t.depth}"><a href="#${slug(t.text)}">${t.text.replace(/\*\*/g, '')}</a></li>`).join('') + '</ol></nav>'
rest = rest.replace('<h1 id="1-introduction">', tocHtml + '<h1 id="1-introduction">')
const css = `
@page { size: A4; margin: 22mm 18mm 20mm 18mm;
  @bottom-left { content: "Books Club in a Box · Software Requirements Specification v1.0"; font: 8.5pt 'Segoe UI', Arial, sans-serif; color: #777; }
  @bottom-right { content: "Page " counter(page) " of " counter(pages); font: 8.5pt 'Segoe UI', Arial, sans-serif; color: #777; } }
@page :first { @bottom-left { content: none; } @bottom-right { content: none; } }
body { font: 10.5pt/1.5 'Segoe UI', Calibri, Arial, sans-serif; color: #222; }
h1, h2, h3 { font-family: Georgia, 'Times New Roman', serif; color: #6e1d22; page-break-after: avoid; break-after: avoid; }
h1 { font-size: 20pt; border-bottom: 2px solid #b88b3b; padding-bottom: 4pt; margin: 0 0 12pt; break-before: page; }
h2 { font-size: 14.5pt; margin: 18pt 0 6pt; } h3 { font-size: 12pt; margin: 14pt 0 4pt; color: #3a332d; }
p { margin: 0 0 7pt; } ul { margin: 0 0 8pt 18pt; padding: 0; } li { margin: 0 0 3pt; }
table { width: 100%; border-collapse: collapse; margin: 6pt 0 12pt; font-size: 8.8pt; line-height: 1.35; page-break-inside: auto; }
tr { break-inside: avoid; } th, td { border: 1px solid #b9ad9b; padding: 4pt 5pt; vertical-align: top; text-align: left; }
td:first-child, th:first-child { white-space: nowrap; }
th { background: #efe6d6; color: #3a2a1e; font-weight: 600; }
figure { margin: 10pt 0 14pt; break-inside: avoid; text-align: center; }
figure img { max-width: 100%; max-height: 205mm; border: 1px solid #d7cdbd; }
figcaption { font-size: 9pt; color: #555; font-style: italic; margin-top: 4pt; }
code { font-family: Consolas, monospace; font-size: 9pt; background: #f3eee5; padding: 0 2pt; }
a { color: #6e1d22; text-decoration: none; }
.cover { height: 250mm; display: flex; flex-direction: column; justify-content: center; }
.cover h1 { break-before: auto; font-size: 30pt; border: 0; margin-bottom: 6pt; color: #6e1d22; }
.cover h2 { font-size: 24pt; color: #222; margin: 0 0 12pt; } .cover p { font-size: 12pt; color: #444; }
.cover table { width: 75%; margin-top: 24pt; font-size: 10.5pt; }
.toc { break-before: page; } .toc ol { list-style: none; padding: 0; } .toc li { margin: 3pt 0; }
.toc .toc-2 { margin-left: 18pt; font-size: 9.5pt; } .toc .toc-1 { font-weight: 600; margin-top: 8pt; }
h2#document-control { break-before: page; font-size: 20pt; border-bottom: 2px solid #b88b3b; padding-bottom: 4pt; }
`
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Software Requirements Specification: Books Club in a Box</title><style>${css}</style></head>
<body><section class="cover">${cover}</section>${rest}</body></html>`
fs.writeFileSync(path.join(root, `${NAME}.html`), html)

/* --------------------------------- DOCX ---------------------------------- */
const PAGE_W = 11906, MARGIN = 1080, CONTENT_W = PAGE_W - 2 * MARGIN   // A4, 0.75 inch margins
const FONT = 'Calibri', SERIF = 'Georgia', ACCENT = '6E1D22'

function inlineRuns(list, style = {}) {
  const runs = []
  for (const t of list || []) {
    if (t.type === 'strong') runs.push(...inlineRuns(t.tokens, { ...style, bold: true }))
    else if (t.type === 'em') runs.push(...inlineRuns(t.tokens, { ...style, italics: true }))
    else if (t.type === 'codespan') runs.push(new TextRun({ text: unescape(t.text), font: 'Consolas', size: 18, ...style }))
    else if (t.type === 'link') runs.push(new ExternalHyperlink({ link: t.href, children: [new TextRun({ text: unescape(t.text), style: 'Hyperlink', ...style })] }))
    else if (t.type === 'br') runs.push(new TextRun({ break: 1 }))
    else if (t.tokens) runs.push(...inlineRuns(t.tokens, style))
    else runs.push(new TextRun({ text: unescape(t.text ?? t.raw ?? ''), ...style }))
  }
  return runs
}
function unescape(text) {
  return String(text).replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
}
function pngSize(file) {
  const buffer = fs.readFileSync(file)
  return { buffer, width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) }
}
function imageBlock(token) {
  const { buffer, width, height } = pngSize(path.join(root, token.href))
  const maxW = 640, maxH = 820   // pixels at 96 dpi (content width is about 6.7 in)
  const scale = Math.min(maxW / width, maxH / height, 1)
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 120, after: 60 }, keepNext: true,
      children: [new ImageRun({ type: 'png', data: buffer, transformation: { width: Math.round(width * scale), height: Math.round(height * scale) } })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 240 }, children: [new TextRun({ text: token.text, italics: true, size: 18, color: '555555' })] }),
  ]
}
function columnWidths(token) {
  const lengths = token.header.map((cell, index) => Math.max(cell.text.length, ...token.rows.map(row => Math.min(row[index].text.length, 160))))
  const longestWord = token.header.map((cell, index) => Math.max(...[cell, ...token.rows.map(row => row[index])].map(c => Math.max(...c.text.split(/s+/).map(w => w.length)))))
  const weights = lengths.map((length, index) => Math.max(6, Math.sqrt(length) * 4, longestWord[index] * 1.15))
  const total = weights.reduce((a, b) => a + b, 0)
  const widths = weights.map(weight => Math.round(CONTENT_W * weight / total))
  widths[widths.length - 1] += CONTENT_W - widths.reduce((a, b) => a + b, 0)
  return widths
}
const border = { style: BorderStyle.SINGLE, size: 4, color: 'B9AD9B' }
const borders = { top: border, bottom: border, left: border, right: border }
function tableBlock(token) {
  const widths = columnWidths(token)
  const cell = (content, index, header) => new TableCell({
    width: { size: widths[index], type: WidthType.DXA }, borders,
    shading: header ? { type: ShadingType.CLEAR, color: 'auto', fill: 'EFE6D6' } : undefined,
    margins: { top: 60, bottom: 60, left: 90, right: 90 },
    children: [new Paragraph({ spacing: { after: 0 }, children: inlineRuns(content.tokens, { size: 17, bold: header || undefined }) })],
  })
  return [new Table({
    width: { size: CONTENT_W, type: WidthType.DXA }, columnWidths: widths,
    rows: [
      new TableRow({ tableHeader: true, children: token.header.map((content, index) => cell(content, index, true)) }),
      ...token.rows.map(row => new TableRow({ cantSplit: true, children: row.map((content, index) => cell(content, index, false)) })),
    ],
  }), new Paragraph({ spacing: { after: 120 }, children: [] })]
}

const children = []
let seenTitle = false, coverDone = false
for (const token of tokens) {
  if (token.type === 'heading') {
    if (!seenTitle) {
      seenTitle = true
      children.push(new Paragraph({ spacing: { before: 2400, after: 200 }, children: [new TextRun({ text: token.text, font: SERIF, size: 52, bold: true, color: ACCENT })] }))
      continue
    }
    if (!coverDone && token.depth === 2 && token.text !== 'Document Control') {
      children.push(new Paragraph({ spacing: { after: 240 }, children: [new TextRun({ text: token.text, font: SERIF, size: 44, bold: true })] }))
      continue
    }
    if (token.text === 'Document Control') {
      coverDone = true
      children.push(new Paragraph({ children: [new PageBreak()] }))
      children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: inlineRuns(token.tokens) }))
      continue
    }
    if (token.depth === 1) {
      if (token.text === '1. Introduction') {
        children.push(new Paragraph({ children: [new PageBreak()] }))
        children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun('Contents')] }))
        children.push(new TableOfContents('Contents', { hyperlink: true, headingStyleRange: '1-2' }))
        children.push(new Paragraph({ children: [new TextRun({ text: 'Right-click the contents and choose "Update field" if page numbers are missing.', italics: true, size: 16, color: '777777' })] }))
      }
      children.push(new Paragraph({ children: [new PageBreak()] }))
    }
    const level = { 1: HeadingLevel.HEADING_1, 2: HeadingLevel.HEADING_2, 3: HeadingLevel.HEADING_3 }[token.depth] || HeadingLevel.HEADING_3
    children.push(new Paragraph({ heading: level, children: inlineRuns(token.tokens) }))
  } else if (token.type === 'paragraph') {
    const images = token.tokens.filter(t => t.type === 'image')
    if (images.length && token.tokens.every(t => t.type === 'image' || (t.type === 'text' && !t.text.trim()))) images.forEach(image => children.push(...imageBlock(image)))
    else children.push(new Paragraph({ spacing: { after: 140 }, children: inlineRuns(token.tokens, coverDone ? {} : { size: 26, color: '444444' }) }))
  } else if (token.type === 'table') {
    children.push(...tableBlock(token))
  } else if (token.type === 'list') {
    for (const item of token.items) {
      const inline = item.tokens.flatMap(t => t.tokens || [t])
      children.push(new Paragraph({ numbering: { reference: token.ordered ? 'numbers' : 'bullets', level: 0 }, spacing: { after: 60 }, children: inlineRuns(inline) }))
    }
  }
}

const doc = new Document({
  creator: 'Books Club in a Box project team',
  title: 'Software Requirements Specification: Books Club in a Box',
  features: { updateFields: true },
  styles: {
    default: { document: { run: { font: FONT, size: 21 } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: SERIF, size: 36, bold: true, color: ACCENT }, paragraph: { spacing: { before: 120, after: 200 }, keepNext: true, outlineLevel: 0, border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: 'B88B3B', space: 4 } } } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: SERIF, size: 28, bold: true, color: ACCENT }, paragraph: { spacing: { before: 300, after: 120 }, keepNext: true, outlineLevel: 1 } },
      { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: SERIF, size: 24, bold: true, color: '3A332D' }, paragraph: { spacing: { before: 240, after: 80 }, keepNext: true, outlineLevel: 2 } },
    ],
  },
  numbering: { config: [
    { reference: 'bullets', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } }] },
    { reference: 'numbers', levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } }] },
  ] },
  sections: [{
    properties: { page: { size: { width: PAGE_W, height: 16838 }, margin: { top: 1200, bottom: 1100, left: MARGIN, right: MARGIN } }, titlePage: true },
    headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: 'Software Requirements Specification · Books Club in a Box', size: 16, color: '888888' })] })] }) },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [
      new TextRun({ children: ['Page ', PageNumber.CURRENT, ' of ', PageNumber.TOTAL_PAGES], size: 16, color: '888888' })] })] }) },
    children,
  }],
})
fs.writeFileSync(path.join(root, `${NAME}.docx`), await Packer.toBuffer(doc))
console.log('Wrote', `${NAME}.docx`, 'and', `${NAME}.html`)
