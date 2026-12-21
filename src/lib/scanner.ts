// Lecture des codes-barres produits : l'API du navigateur quand elle existe (Chrome Android),
// sinon un lecteur WebAssembly embarqué (Safari iPhone n'a pas BarcodeDetector).
const FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e'];

export interface Detecteur { detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]>; }

export async function creerDetecteur(): Promise<Detecteur> {
  const natif = (globalThis as { BarcodeDetector?: { new (o: { formats: string[] }): Detecteur; getSupportedFormats?: () => Promise<string[]> } }).BarcodeDetector;
  if (natif) {
    const ok = await natif.getSupportedFormats?.().catch(() => []) ?? [];
    if (ok.includes('ean_13')) return new natif({ formats: FORMATS.filter((f) => ok.includes(f)) });
  }
  const [{ BarcodeDetector, prepareZXingModule }, { default: wasm }] = await Promise.all([
    import('barcode-detector/ponyfill'),
    import('zxing-wasm/reader/zxing_reader.wasm?url'),
  ]);
  prepareZXingModule({ overrides: { locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasm : prefix + path) } });
  return new BarcodeDetector({ formats: FORMATS as never }) as unknown as Detecteur;
}

/** Garde un code EAN/UPC plausible (8 à 14 chiffres). */
export const codeValide = (c: string) => /^\d{8,14}$/.test(c.trim());
