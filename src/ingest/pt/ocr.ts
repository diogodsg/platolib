/**
 * OCR posicional dos scans da tradução de Carlos Alberto Nunes.
 *
 * Por que refazer o OCR em vez de usar o do Archive.org: aquele foi feito sobre
 * scans bitonais de 200 dpi e saiu corrompido (`guando` por *quando*, `bomem`
 * por *homem*), mas o dano decisivo é outro — ele achata a página numa coluna
 * só de texto, destruindo a marginália. E é justamente na margem esquerda que a
 * edição da UFPA imprime a referência Stephanus, sem a qual o português não
 * entra na visão paralela.
 *
 * Aqui o OCR sai em hOCR, com a caixa de cada palavra. Com a coordenada x dá
 * para separar margem de corpo, que é exatamente a informação que o OCR antigo
 * jogou fora.
 */

import { $ } from "bun";
import { mkdir, readdir } from "node:fs/promises";

export interface OcrWord {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  text: string;
  /** Confiança do tesseract, 0–100. */
  conf: number;
}

export interface OcrPage {
  page: number;
  width: number;
  height: number;
  words: OcrWord[];
}

const TOOLS = process.env.BIB_OCR_TOOLS ?? "";
const TESSERACT = `${TOOLS}/usr/bin/tesseract`;

const env = {
  ...process.env,
  LD_LIBRARY_PATH: `${TOOLS}/usr/lib`,
  TESSDATA_PREFIX: `${TOOLS}/usr/share/tessdata`,
  OMP_THREAD_LIMIT: "1", // paralelizamos por página, não dentro dela
};

const WORD_RE =
  /<span class='ocrx_word'[^>]*title='bbox (\d+) (\d+) (\d+) (\d+); x_wconf (\d+)'[^>]*>(.*?)<\/span>/gs;
const PAGE_RE = /<div class='ocr_page'[^>]*title='[^']*bbox 0 0 (\d+) (\d+)/;
const TAG_RE = /<[^>]+>/g;

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}

export function parseHocr(hocr: string, page: number): OcrPage {
  const dims = PAGE_RE.exec(hocr);
  const words: OcrWord[] = [];
  for (const m of hocr.matchAll(WORD_RE)) {
    const text = decodeEntities(m[6]!.replace(TAG_RE, "")).trim();
    if (!text) continue;
    words.push({
      x0: Number(m[1]),
      y0: Number(m[2]),
      x1: Number(m[3]),
      y1: Number(m[4]),
      conf: Number(m[5]),
      text,
    });
  }
  return {
    page,
    width: Number(dims?.[1] ?? 0),
    height: Number(dims?.[2] ?? 0),
    words,
  };
}

/** Renderiza as páginas do PDF como PNG em escala de cinza a 300 dpi. */
export async function renderPages(pdf: string, outDir: string): Promise<void> {
  await mkdir(outDir, { recursive: true });
  const existing = (await readdir(outDir)).filter((f) => f.endsWith(".png"));
  if (existing.length > 0) return; // já renderizado
  await $`pdftoppm -r 300 -gray -png ${pdf} ${outDir}/p`.quiet();
}

/**
 * OCR de todas as páginas, em paralelo por página.
 *
 * Cada processo do tesseract fica com uma thread (OMP_THREAD_LIMIT=1) porque
 * paralelizar por página aproveita melhor os núcleos do que deixar o tesseract
 * paralelizar internamente uma página só.
 */
export async function ocrDirectory(
  dir: string,
  concurrency = Math.max(1, (navigator.hardwareConcurrency ?? 4) - 1),
  onProgress?: (done: number, total: number) => void,
): Promise<OcrPage[]> {
  const files = (await readdir(dir)).filter((f) => f.endsWith(".png")).sort();
  const results: OcrPage[] = new Array(files.length);
  let next = 0;
  let done = 0;

  async function worker() {
    for (;;) {
      const i = next++;
      if (i >= files.length) return;
      const file = files[i]!;
      const base = `${dir}/${file.replace(/\.png$/, "")}`;
      const cached = Bun.file(`${base}.hocr`);

      let hocr: string;
      if (await cached.exists()) {
        hocr = await cached.text();
      } else {
        await $`${TESSERACT} ${dir}/${file} ${base} -l por --psm 6 hocr`
          .env(env)
          .quiet();
        hocr = await Bun.file(`${base}.hocr`).text();
      }

      const pageNo = Number(/(\d+)$/.exec(file.replace(/\.png$/, ""))?.[1] ?? i + 1);
      results[i] = parseHocr(hocr, pageNo);
      onProgress?.(++done, files.length);
    }
  }

  await Promise.all(Array.from({ length: concurrency }, worker));
  return results.filter(Boolean);
}
