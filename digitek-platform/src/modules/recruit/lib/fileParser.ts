// חילוץ טקסט מקו"ח בדפדפן — פורט מ-eligibility-engine.
// pdfjs-dist בגרסת legacy (תואם iOS Safari 12+) ו-mammoth ל-DOCX — שניהם dynamic import,
// כדי שלא ייכנסו ל-bundle הראשי (נטענים רק כשמעלים קובץ בפועל).

async function loadPdfjs() {
  const [pdfjsLib, worker] = await Promise.all([
    import('pdfjs-dist/legacy/build/pdf.mjs'),
    import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'),
  ]);
  pdfjsLib.GlobalWorkerOptions.workerSrc = worker.default;
  return pdfjsLib;
}

export async function parsePdf(file: File): Promise<string> {
  const pdfjsLib = await loadPdfjs();
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    pages.push(content.items.map(item => ('str' in item ? item.str : '')).join(' '));
  }
  return pages.join('\n\n');
}

/** מרנדר את העמוד הראשון של PDF לתמונה ומחזיר base64 (PNG, בלי הקידומת data:).
 *  משמש ל-fallback של קו"ח סרוק — נשלח ל-Gemini vision. */
export async function renderPdfFirstPageImage(file: File): Promise<string> {
  const pdfjsLib = await loadPdfjs();
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const page = await pdf.getPage(1);
  const viewport = page.getViewport({ scale: 1.5 });
  const canvas = document.createElement('canvas');
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas 2d context unavailable');
  await page.render({ canvasContext: ctx, viewport, canvas }).promise;
  return canvas.toDataURL('image/png').split(',')[1];
}

export async function parseDocx(file: File): Promise<string> {
  const mammoth = await import('mammoth');
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  return result.value;
}

export async function parseCvFile(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  if (name.endsWith('.pdf')) return parsePdf(file);
  if (name.endsWith('.docx') || name.endsWith('.doc')) return parseDocx(file);
  throw new Error('סוג קובץ לא נתמך — יש להעלות PDF או DOCX');
}

export function isCvFileSupported(file: File): boolean {
  const name = file.name.toLowerCase();
  return name.endsWith('.pdf') || name.endsWith('.docx') || name.endsWith('.doc');
}

export const CV_ACCEPT = '.pdf,.docx,.doc';
export const CV_MAX_MB = 10;
