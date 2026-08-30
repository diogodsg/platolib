/**
 * Baixa o TEI do Perseus para data/raw/, com cache em disco.
 *
 * Usa raw.githubusercontent em vez da API do GitHub porque a API tem limite de
 * 60 requisições por hora sem autenticação e nós precisamos de ~72 arquivos.
 * O raw não tem limite prático.
 *
 * O Perseus não é consistente na numeração de versão: a maioria das obras é
 * `perseus-grc2`, mas o Eutífron é `perseus-grc1`. Em vez de manter uma tabela
 * de exceções que envelhece mal, tentamos as versões em ordem decrescente e
 * usamos a primeira que existir.
 */

import { WORKS } from "./works.ts";

const RAW_BASE =
  "https://raw.githubusercontent.com/PerseusDL/canonical-greekLit/master/data/tlg0059";

export const RAW_DIR = new URL("../../data/raw/", import.meta.url).pathname;

/** Versões a tentar, da mais nova para a mais antiga. */
const VERSIONS = [3, 2, 1];

export type Lang = "grc" | "eng";

export interface FetchedText {
  tlg: string;
  lang: Lang;
  /** Nome do arquivo no Perseus, preservado para rastreabilidade da fonte. */
  filename: string;
  xml: string;
}

async function fetchWithRetry(url: string, tries = 3): Promise<Response> {
  let lastErr: unknown;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url);
      // 404 é resposta legítima aqui (versão não existe), não erro de rede.
      if (res.ok || res.status === 404) return res;
      lastErr = new Error(`HTTP ${res.status}`);
    } catch (err) {
      lastErr = err;
    }
    await Bun.sleep(400 * (i + 1));
  }
  throw new Error(`Falha ao buscar ${url}: ${lastErr}`);
}

/** Busca uma edição, do cache se disponível. Retorna null se o Perseus não a tiver. */
export async function fetchEdition(
  tlg: string,
  lang: Lang,
): Promise<FetchedText | null> {
  for (const v of VERSIONS) {
    const filename = `tlg0059.${tlg}.perseus-${lang}${v}.xml`;
    const cached = Bun.file(`${RAW_DIR}${filename}`);

    if (await cached.exists()) {
      return { tlg, lang, filename, xml: await cached.text() };
    }

    const res = await fetchWithRetry(`${RAW_BASE}/${tlg}/${filename}`);
    if (res.status === 404) continue;

    const xml = await res.text();
    await Bun.write(`${RAW_DIR}${filename}`, xml);
    return { tlg, lang, filename, xml };
  }
  return null;
}

/** Baixa as duas edições das 36 obras. Sequencial de propósito: não martelar o GitHub. */
export async function fetchAll(): Promise<void> {
  let ok = 0;
  const missing: string[] = [];

  for (const work of WORKS) {
    const parts: string[] = [];
    for (const lang of ["grc", "eng"] as const) {
      const got = await fetchEdition(work.tlg, lang);
      if (got) {
        parts.push(got.filename.replace(`tlg0059.${work.tlg}.perseus-`, ""));
        ok++;
      } else {
        missing.push(`${work.slug}/${lang}`);
      }
    }
    console.log(`  ${work.slug.padEnd(16)} ${parts.join("  ")}`);
  }

  console.log(`\n${ok} edições em cache. Faltando: ${missing.length ? missing.join(", ") : "nenhuma"}`);
}

if (import.meta.main) {
  console.log("Baixando TEI do Perseus (tlg0059)…\n");
  await fetchAll();
}
