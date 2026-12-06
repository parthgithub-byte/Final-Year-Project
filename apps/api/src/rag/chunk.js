// Page-aware chunking: about 700 characters per chunk with ~100 characters of overlap,
// cut at line or sentence boundaries, never across pages (so every chunk has one page).
// Each chunk remembers the nearest markdown heading above it, which helps both the
// reader ("Step 2: Device and IP comparison") and retrieval.

export const CHUNK_SIZE = 700;
export const OVERLAP = 100;

export function chunkPages(pages, { size = CHUNK_SIZE, overlap = OVERLAP } = {}) {
  const chunks = [];
  for (const { page, text } of pages) {
    let section = null;
    let buf = ""; // text of the chunk being built
    let fresh = false; // has buf got new text since the last flush (not just the overlap)?

    const flush = (keepOverlap) => {
      const t = buf.trim();
      if (fresh && t.length > 20) chunks.push({ page, section, text: t });
      // carry the tail over so a sentence cut at the edge is still findable
      buf = keepOverlap ? tail(t, overlap) : "";
      fresh = false;
    };

    for (const piece of pieces(text, size)) {
      const heading = piece.match(/^#{1,6}\s+(.+)/);
      if (heading) {
        flush(false); // a new section starts clean
        section = heading[1].trim();
        continue;
      }
      if (fresh && buf.length + piece.length > size) flush(true);
      buf += (buf ? " " : "") + piece;
      fresh = true;
    }
    flush(false);
  }
  return chunks;
}

// Lines, and lines longer than a chunk split into sentences.
function pieces(text, size) {
  const out = [];
  for (const line of text.replace(/\r/g, "").split("\n")) {
    const l = line.trim();
    if (!l) continue;
    if (l.length <= size) out.push(l);
    else out.push(...l.split(/(?<=[.!?])\s+/));
  }
  return out;
}

// last n characters, starting at a word boundary
function tail(text, n) {
  if (text.length <= n) return text;
  const t = text.slice(-n);
  const space = t.indexOf(" ");
  return space >= 0 ? t.slice(space + 1) : t;
}
