// Reads the words of a CV inside the browser. The page loads this only when someone chooses a file, and the file goes nowhere.
import { guess } from "./guess.js";
export { guess };

const BIG = 15e6, LONG = 4e6, PAGES = 12; // no CV is larger, and a phone should not have to try

/** One file out of a Word or OpenDocument file, which is a zip. */
async function unzip(bytes, wanted) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.length), u16 = (i) => v.getUint16(i, true), u32 = (i) => v.getUint32(i, true), out = [];
  let end = bytes.length - 22; while (end >= 0 && u32(end) !== 0x06054b50) end--;
  if (end < 0) throw new Error("not a zip");
  for (let n = u16(end + 10), i = u32(end + 16); n-- > 0 && u32(i) === 0x02014b50; i += 46 + u16(i + 28) + u16(i + 30) + u16(i + 32)) {
    const name = new TextDecoder().decode(bytes.subarray(i + 46, i + 46 + u16(i + 28))); if (!wanted.test(name)) continue;
    const at = u32(i + 42), from = at + 30 + u16(at + 26) + u16(at + 28), packed = bytes.subarray(from, from + u32(i + 20));
    if (!u16(i + 10)) { out.push([name, new TextDecoder().decode(packed.subarray(0, LONG))]); continue; }
    const reader = new Blob([packed]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(), decode = new TextDecoder(); let text = "";
    for (let r; text.length < LONG && !(r = await reader.read()).done;) text += decode.decode(r.value, { stream: true }); // stops a small file that unpacks to gigabytes
    reader.cancel().catch(() => {}); out.push([name, text]);
  }
  return out;
}
const SIGNS = { lt: "<", gt: ">", quot: '"', apos: "'", amp: "&" };
const words = (xml) => xml.replace(/<(?:w:tab|w:br|w:cr|text:tab|text:line-break|text:s)\b[^>]*>/g, " ").replace(/<\/(?:w:p|text:p|text:h)>/g, "\n").replace(/<[^>]*>/g, "").replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (all, hex, n, name) => (name ? SIGNS[name] ?? all : String.fromCodePoint(Math.min(0x10ffff, hex ? parseInt(hex, 16) : +n))));
async function office(bytes) {
  const parts = await unzip(bytes, /^(?:word\/(?:document|header\d*|footer\d*)|content)\.xml$/), order = (name) => (/header/.test(name) ? 0 : /footer/.test(name) ? 2 : 1); // a name and address often sit in the header
  return parts.sort((a, b) => order(a[0]) - order(b[0])).map(([, xml]) => words(xml)).join("\n");
}

async function pdf(bytes) {
  const { getDocument, GlobalWorkerOptions } = await import("./pdf.mjs");
  GlobalWorkerOptions.workerSrc = new URL("./pdf.worker.mjs", import.meta.url).href;
  const task = getDocument({ data: bytes, verbosity: 0, disableFontFace: true, useSystemFonts: false });
  try {
    const doc = await task.promise; let text = "";
    for (let n = 1; n <= Math.min(PAGES, doc.numPages); n++) {
      let y; for (const { str, hasEOL, transform } of (await (await doc.getPage(n)).getTextContent()).items) { if (str && y !== undefined && Math.abs(transform[5] - y) > 2 && !text.endsWith("\n")) text += "\n"; if (str) y = transform[5]; text += str + (hasEOL ? "\n" : ""); }
      text += "\n";
    }
    return text;
  } finally { await task.destroy(); }
}

/** The words in a PDF, Word, OpenDocument or text file. It throws when it can't read the file. */
export async function wordsIn(file) {
  if (file.size > BIG) throw new Error("too big");
  const bytes = new Uint8Array(await file.arrayBuffer()), starts = (s) => [...s].every((c, i) => bytes[i] === c.charCodeAt(0));
  if (new TextDecoder("latin1").decode(bytes.subarray(0, 1024)).includes("%PDF-")) return pdf(bytes);
  if (starts("PK\x03\x04")) return office(bytes);
  if (/\.(?:txt|md)$/i.test(file.name) || file.type === "text/plain") return new TextDecoder().decode(bytes);
  throw new Error("another kind of file");
}
