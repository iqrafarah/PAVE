// The CV or the letter as a pdf file in the browser (iOS ApplicationPDF), for a share that takes them along. The pages
// on screen are drawn into a picture per A4 page (an SVG with the page in it, onto a canvas) and the pictures are put in
// a pdf, one page each. The browser has no other way to make a pdf file without the print window.

const XHTML = 'http://www.w3.org/1999/xhtml';
/** Pixels per point of the page: sharp enough to print, small enough to share (the bucket takes 5 MB a file). */
const SCALE = 2;
const JPEG_QUALITY = 0.9;
const FONT_SHEETS = /fonts\.googleapis\.com/;

const dataUrls = new Map<string, Promise<string | null>>();

function toDataUrl(url: string) {
  if (url.startsWith('data:')) return Promise.resolve(url);
  let found = dataUrls.get(url);
  if (!found) {
    found = fetch(url)
      .then((response) => (response.ok ? response.blob() : null))
      .then((blob) => (blob ? new Promise<string | null>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(blob);
      }) : null))
      .catch(() => null);
    dataUrls.set(url, found);
  }
  return found;
}

/** The rules of the app's own style sheets: a picture of a page cannot load them itself. */
function ownCss() {
  let css = '';
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      for (const rule of Array.from(sheet.cssRules)) css += `${rule.cssText}\n`;
    } catch {
      // A sheet of another site (the fonts) cannot be read; its faces are fetched below.
    }
  }
  return css;
}

let fontFaces: Promise<string> | null = null;

/** The latin faces of the web fonts, with the font files inside, so the picture has the same letters as the screen. */
function webFonts() {
  fontFaces ??= (async () => {
    const links = Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')).filter((link) => FONT_SHEETS.test(link.href));
    let css = '';
    for (const link of links) {
      const sheet = await fetch(link.href).then((response) => (response.ok ? response.text() : '')).catch(() => '');
      for (const block of sheet.split(/(?=\/\*)/)) {
        if (!/^\/\* latin \*\//.test(block)) continue;
        let face = block;
        for (const [whole, url] of block.matchAll(/url\(([^)]+)\)/g)) {
          const data = await toDataUrl(url!.replace(/["']/g, ''));
          if (data) face = face.replace(whole, `url(${data})`);
        }
        css += face;
      }
    }
    return css;
  })();
  return fontFaces;
}

async function withImagesInside(root: HTMLElement) {
  const copy = root.cloneNode(true) as HTMLElement;
  for (const image of Array.from(copy.querySelectorAll('img'))) {
    const data = image.src ? await toDataUrl(image.src) : null;
    if (data) image.setAttribute('src', data);
    else image.remove();
  }
  return copy;
}

async function drawPage(pages: HTMLElement, css: string, page: number, width: number, height: number) {
  const frame = document.createElementNS(XHTML, 'div') as HTMLDivElement;
  frame.setAttribute('style', `position:relative;width:${width}px;height:${height}px;overflow:hidden;background:#fff`);
  const style = document.createElementNS(XHTML, 'style');
  style.textContent = css;
  const shift = document.createElementNS(XHTML, 'div') as HTMLDivElement;
  shift.setAttribute('style', `position:absolute;left:0;top:${-page * height}px`);
  shift.append(pages.cloneNode(true));
  frame.append(style, shift);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><foreignObject x="0" y="0" width="100%" height="100%">${new XMLSerializer().serializeToString(frame)}</foreignObject></svg>`;

  const picture = new Image();
  picture.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await picture.decode();
  // The letters of an embedded font can arrive a moment after the picture says it is ready.
  await new Promise((resolve) => setTimeout(resolve, 60));

  const canvas = document.createElement('canvas');
  canvas.width = width * SCALE;
  canvas.height = height * SCALE;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No canvas');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY));
  if (!blob) throw new Error('No picture');
  return { bytes: new Uint8Array(await blob.arrayBuffer()), width: canvas.width, height: canvas.height };
}

interface PdfImage {
  bytes: Uint8Array;
  width: number;
  height: number;
}

/** A pdf with one picture per page, filling the page. */
export function applyPdfFromImages(images: PdfImage[], width: number, height: number) {
  const encoder = new TextEncoder();
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (chunk: string | Uint8Array) => {
    const bytes = typeof chunk === 'string' ? encoder.encode(chunk) : chunk;
    parts.push(bytes);
    length += bytes.length;
  };
  const object = (id: number, ...body: (string | Uint8Array)[]) => {
    offsets[id] = length;
    push(`${id} 0 obj\n`);
    body.forEach(push);
    push('\nendobj\n');
  };

  push('%PDF-1.4\n');
  push(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));
  const pageIds = images.map((_, index) => 3 + index * 3);
  object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  object(2, `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${images.length} >>`);
  images.forEach((image, index) => {
    const [page, content, picture] = [3 + index * 3, 4 + index * 3, 5 + index * 3];
    const draw = `q ${width} 0 0 ${height} 0 0 cm /Im0 Do Q`;
    object(page, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /XObject << /Im0 ${picture} 0 R >> >> /Contents ${content} 0 R >>`);
    object(content, `<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`);
    object(
      picture,
      `<< /Type /XObject /Subtype /Image /Width ${image.width} /Height ${image.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.bytes.length} >>\nstream\n`,
      image.bytes,
      '\nendstream',
    );
  });
  const count = 3 + images.length * 3;
  const table = length;
  push(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for (let id = 1; id < count; id += 1) push(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
  push(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF\n`);
  return new Blob(parts as BlobPart[], { type: 'application/pdf' });
}

/** The pages drawn in `pages` (ApplyPages, every page under the other with no room between them) as a pdf. */
export async function applyPdfFile(pages: HTMLElement, count: number, width: number, height: number) {
  await document.fonts?.ready;
  const [css, fonts, copy] = await Promise.all([Promise.resolve(ownCss()), webFonts(), withImagesInside(pages)]);
  const images: PdfImage[] = [];
  for (let page = 0; page < count; page += 1) images.push(await drawPage(copy, fonts + css, page, width, height));
  return applyPdfFromImages(images, width, height);
}
