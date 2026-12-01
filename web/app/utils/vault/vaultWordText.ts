// A Word file (.docx) read in the browser, as iOS VaultWordText does: the text of the letterhead, the document and the
// footers, and the pictures in it (a logo in the letterhead, photos in a report) for Ayla to cut a logo or a cover from.
// A .docx is a zip; its parts are unpacked with the browser's own DecompressionStream, so no library is needed.

const MAXIMUM_PART_SIZE = 20_000_000;
// Smaller than this is an icon or a bullet, not a logo or a photo.
const MINIMUM_PICTURE_SIZE = 1500;

interface ZipEntry {
  method: number;
  start: number;
  compressedSize: number;
  size: number;
}

export function isWord(file: File) {
  return file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || /\.docx$/i.test(file.name);
}

function endOfCentralDirectory(bytes: Uint8Array, view: DataView) {
  for (let offset = bytes.length - 22; offset >= Math.max(0, bytes.length - 65_557); offset -= 1) {
    if (view.getUint32(offset, true) === 0x06054b50) return offset;
  }
  return -1;
}

/** The parts of a zip file by name; each is unpacked only when it is read. */
export function zipEntries(buffer: ArrayBuffer): Map<string, ZipEntry> {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const end = endOfCentralDirectory(bytes, view);
  if (end < 0) throw new Error('not a zip');
  const count = view.getUint16(end + 10, true);
  let offset = view.getUint32(end + 16, true);
  const entries = new Map<string, ZipEntry>();
  const decoder = new TextDecoder();
  for (let index = 0; index < count; index += 1) {
    if (view.getUint32(offset, true) !== 0x02014b50) throw new Error('not a zip');
    const method = view.getUint16(offset + 10, true);
    const compressedSize = view.getUint32(offset + 20, true);
    const size = view.getUint32(offset + 24, true);
    const nameLength = view.getUint16(offset + 28, true);
    const extraLength = view.getUint16(offset + 30, true);
    const commentLength = view.getUint16(offset + 32, true);
    const localHeader = view.getUint32(offset + 42, true);
    const name = decoder.decode(bytes.subarray(offset + 46, offset + 46 + nameLength));
    const localNameLength = view.getUint16(localHeader + 26, true);
    const localExtraLength = view.getUint16(localHeader + 28, true);
    const start = localHeader + 30 + localNameLength + localExtraLength;
    if (start + compressedSize <= bytes.length && size <= MAXIMUM_PART_SIZE) entries.set(name, { method, start, compressedSize, size });
    offset += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

export async function readPart(buffer: ArrayBuffer, entry: ZipEntry): Promise<Uint8Array<ArrayBuffer>> {
  const raw = new Uint8Array(buffer, entry.start, entry.compressedSize);
  if (entry.method === 0) return raw.slice();
  if (entry.method !== 8) throw new Error('unsupported compression');
  const stream = new Blob([raw.slice()]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

function decodeEntities(text: string) {
  return text.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
}

/** The words of WordprocessingML: each `<w:t>` run, a new line for each paragraph and break, and tabs kept. */
export function plainTextFromWordXml(xml: string) {
  let result = '';
  for (const match of xml.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>|<\/w:p>|<w:tab\/>|<w:br\/>|<w:cr\/>/g)) {
    if (match[1] !== undefined) result += decodeEntities(match[1]);
    else if (match[0] === '<w:tab/>') result += '\t';
    else result += '\n';
  }
  return result.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

const partOrder = (name: string) => (name.startsWith('word/header') ? 0 : name === 'word/document.xml' ? 1 : 2);

/** The letterhead first, then the document, then the footers, as you read the page. */
export async function wordText(buffer: ArrayBuffer): Promise<string | null> {
  let entries: Map<string, ZipEntry>;
  try {
    entries = zipEntries(buffer);
  } catch {
    return null;
  }
  const names = [...entries.keys()]
    .filter((name) => name === 'word/document.xml' || (/^word\/(header|footer)/.test(name) && name.endsWith('.xml')))
    .sort((a, b) => partOrder(a) - partOrder(b) || a.localeCompare(b));
  const texts: string[] = [];
  for (const name of names) {
    try {
      const text = plainTextFromWordXml(new TextDecoder().decode(await readPart(buffer, entries.get(name)!)));
      if (text) texts.push(text);
    } catch {
      // A part that cannot be read is left out; the rest still counts.
    }
  }
  const joined = texts.join('\n\n').trim();
  return joined || null;
}

/** The pictures, PNG and JPEG only, in the order Word numbered them, without tiny icons. */
export async function wordPictures(buffer: ArrayBuffer, limit = 4): Promise<Blob[]> {
  let entries: Map<string, ZipEntry>;
  try {
    entries = zipEntries(buffer);
  } catch {
    return [];
  }
  const names = [...entries.keys()]
    .filter((name) => name.startsWith('word/media/') && /\.(png|jpe?g)$/i.test(name))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const pictures: Blob[] = [];
  for (const name of names) {
    if (pictures.length >= limit) break;
    try {
      const data = await readPart(buffer, entries.get(name)!);
      if (data.length < MINIMUM_PICTURE_SIZE) continue;
      pictures.push(new Blob([data], { type: /\.png$/i.test(name) ? 'image/png' : 'image/jpeg' }));
    } catch {
      // Skip a picture that cannot be unpacked.
    }
  }
  return pictures;
}
