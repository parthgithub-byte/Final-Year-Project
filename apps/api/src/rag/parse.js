// Turns an uploaded file into pages of plain text: [{ page, text }].
// PDFs keep their real page numbers so citations can point at "page 3".
// Markdown and text files have no pages, so they are a single page 1.
import { extractText, getDocumentProxy } from "unpdf";

export const ALLOWED_TYPES = {
  "application/pdf": "pdf",
  "text/markdown": "md",
  "text/plain": "txt",
};

export function fileKind(filename, mimeType) {
  const ext = filename.split(".").pop().toLowerCase();
  if (ext === "pdf" || mimeType === "application/pdf") return "pdf";
  if (ext === "md" || ext === "markdown") return "md";
  if (ext === "txt") return "txt";
  return null;
}

export async function parseFile(buffer, filename, mimeType) {
  const kind = fileKind(filename, mimeType);
  if (kind === "pdf") return parsePdf(buffer);
  if (kind === "md" || kind === "txt") return [{ page: 1, text: buffer.toString("utf8") }];
  throw new Error(`Unsupported file type: ${filename}`);
}

async function parsePdf(buffer) {
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const { text } = await extractText(pdf, { mergePages: false }); // one string per page
  return text.map((t, i) => ({ page: i + 1, text: t })).filter((p) => p.text.trim());
}

// "Policy code: SOP-02 | Version: 1" -> "SOP-02"; first "# heading" -> title
export function readMeta(text, filename) {
  const code = text.match(/Policy code:\s*([A-Z]{2,4}-\d{2})/)?.[1] ?? null;
  const title = text.match(/^#\s+(.+)$/m)?.[1]?.trim() ?? filename.replace(/\.[^.]+$/, "");
  const prefix = filename.split("-")[0].toLowerCase();
  const docType = ["typology", "sop", "policy", "guidance", "case"].includes(prefix) ? prefix : "other";
  return { code, title, docType };
}
