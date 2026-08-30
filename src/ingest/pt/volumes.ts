/**
 * Os volumes da tradução de Carlos Alberto Nunes, como publicados pela UFPA e
 * digitalizados no Internet Archive.
 *
 * Não há tabela de páginas por diálogo aqui de propósito. As fronteiras entre
 * diálogos são deduzidas dos próprios números Stephanus: quando a numeração
 * salta para trás, um diálogo terminou e outro começou. Uma tabela de páginas
 * fixa quebraria ao menor deslocamento na digitalização; a numeração Stephanus
 * é intrínseca ao texto.
 *
 * `expects` lista os slugs esperados no volume e serve só para conferência —
 * se a detecção por Stephanus encontrar algo muito diferente, é sinal de que o
 * OCR daquele volume falhou e vale investigar em vez de ingerir lixo.
 */

const ITEM = "escritos-completos-de-platao";
const BASE = `https://archive.org/download/${ITEM}`;

export interface Volume {
  id: string;
  /** Nome do arquivo no Internet Archive, antes de codificar para URL. */
  file: string;
  expects: string[];
}

export const VOLUMES: Volume[] = [
  {
    id: "i-ii",
    file: "Platão (trad. C. A. Nunes) — I-II Apologia de Sócrates, Critão, Menão, Hípias Maior e outros.pdf",
    expects: ["eutifron", "apologia", "criton", "menon", "hipias-maior", "ion",
              "carmides", "laques", "lisis", "eutidemo", "menexeno"],
  },
  {
    id: "iii-iv",
    file: "Platão (trad. C. A. Nunes) — III-IV Portágoras, Górgias, O Banquete, Fedão.pdf",
    expects: ["protagoras", "gorgias", "banquete", "fedon"],
  },
  {
    id: "v",
    file: "Platão (trad. C. A. Nunes) — V Fedro, Cartas, O Primeiro Alcibíades.pdf",
    expects: ["fedro", "cartas", "alcibiades-i"],
  },
  {
    id: "vi-vii",
    file: "Platão (trad. C. A. Nunes) — VI-VII A República.pdf",
    expects: ["republica"],
  },
  {
    id: "viii",
    file: "Platão (trad. C. A. Nunes) — VIII Parmênides, Fílebo.pdf",
    expects: ["parmenides", "filebo"],
  },
  {
    id: "ix",
    file: "Platão (trad. C. A. Nunes) — IX Teeteto, Crátilo.pdf",
    expects: ["teeteto", "cratilo"],
  },
  {
    id: "x",
    file: "Platão (trad. C. A. Nunes) — X Sofista, Político, Apócrifos duvidosos.pdf",
    expects: ["sofista", "politico", "clitofonte", "minos", "hiparco", "os-rivais",
              "teages", "menexeno"],
  },
  {
    id: "xi",
    file: "Platão (trad. C. A. Nunes) — XI Timeu, Crítias, O Segundo Alcibíades, Hípias Menor.pdf",
    expects: ["timeu", "critias", "alcibiades-ii", "hipias-menor"],
  },
  {
    id: "xii-xiii",
    file: "Platão (trad. C. A. Nunes) — XII-XIII Leis e Epínomis.pdf",
    expects: ["leis", "epinomis"],
  },
];

export const volumeUrl = (v: Volume) => `${BASE}/${encodeURIComponent(v.file)}`;
