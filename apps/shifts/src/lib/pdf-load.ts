/**
 * Bozuk XRef’li PDF’leri onarıp pdfjs ile açmak için yardımcılar.
 * "bad XRef entry" Excel/Print-to-PDF çıktılarında sık görülür.
 */

export async function repairPdfBytes(input: Uint8Array | Buffer): Promise<Uint8Array> {
  const { PDFDocument } = await import('pdf-lib');
  const doc = await PDFDocument.load(input, {
    ignoreEncryption: true,
    updateMetadata: false,
    throwOnInvalidObject: false,
  });
  const saved = await doc.save({ useObjectStreams: false });
  return saved instanceof Uint8Array ? saved : new Uint8Array(saved);
}

type PdfJsDoc = {
  numPages: number;
  getPage: (n: number) => Promise<{
    getTextContent: () => Promise<{ items: Array<unknown> }>;
  }>;
  destroy?: () => Promise<void>;
};

async function openWithPdfjs(data: Uint8Array): Promise<PdfJsDoc> {
  await import('pdfjs-dist/legacy/build/pdf.worker.mjs');
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  // Kopya ver — Buffer view’ları bazen XRef okumasını bozuyor
  const copy = new Uint8Array(data);
  return (await pdfjs.getDocument({
    data: copy,
    useSystemFonts: true,
    verbosity: 0,
    stopAtErrors: false,
    isEvalSupported: false,
    useWorkerFetch: false,
    isOffscreenCanvasSupported: false,
  }).promise) as PdfJsDoc;
}

/** Önce doğrudan aç; XRef hatasında pdf-lib ile yeniden yazıp dene. */
export async function openPdfDocument(buffer: Buffer | Uint8Array): Promise<PdfJsDoc> {
  const raw = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  try {
    return await openWithPdfjs(raw);
  } catch (firstErr) {
    const msg = firstErr instanceof Error ? firstErr.message : String(firstErr);
    const xrefish = /xref|cross-?ref|Invalid PDF|FormatError/i.test(msg);
    if (!xrefish) throw firstErr;

    try {
      const repaired = await repairPdfBytes(raw);
      return await openWithPdfjs(repaired);
    } catch (secondErr) {
      const secondMsg = secondErr instanceof Error ? secondErr.message : String(secondErr);
      throw new Error(
        `PDF okunamadı (${msg}). Onarım da başarısız: ${secondMsg}. ` +
          'Dosyayı PDF olarak yeniden kaydedip (Yazdır → PDF) tekrar deneyin.'
      );
    }
  }
}

export async function extractPdfPlainText(buffer: Buffer | Uint8Array): Promise<string> {
  const doc = await openPdfDocument(buffer);
  const parts: string[] = [];
  try {
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p);
      const content = await page.getTextContent();
      for (const it of content.items) {
        if (it && typeof it === 'object' && 'str' in it && typeof (it as { str: unknown }).str === 'string') {
          const s = (it as { str: string }).str.trim();
          if (s) parts.push(s);
        }
      }
      parts.push('\n');
    }
  } finally {
    await doc.destroy?.().catch(() => undefined);
  }
  return parts.join(' ');
}
