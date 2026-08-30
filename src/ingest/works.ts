/**
 * Catálogo canônico do corpus platônico.
 *
 * A numeração tlg001–tlg036 do Perseus (TLG 0059) segue exatamente o arranjo em
 * nove tetralogias atribuído a Trasilo de Mendes, que é como o corpus foi
 * transmitido desde a Antiguidade. Cada tetralogia agrupa quatro obras.
 *
 * `authenticity` reflete o consenso filológico corrente, não a atribuição antiga:
 * Trasilo incluiu no corpus obras hoje tidas como espúrias, e uma biblioteca
 * honesta mostra isso em vez de apagar.
 */

export type Authenticity = "genuine" | "disputed" | "spurious";

export interface WorkDef {
  /** Identificador da obra dentro de TLG 0059 (ex.: "tlg030"). */
  tlg: string;
  slug: string;
  titleGrc: string;
  titleEn: string;
  titlePt: string;
  /** Tetralogia de Trasilo, 1–9. */
  tetralogy: number;
  authenticity: Authenticity;
}

export const WORKS: WorkDef[] = [
  // Tetralogia I — o julgamento e a morte de Sócrates
  { tlg: "tlg001", slug: "eutifron", titleGrc: "Εὐθύφρων", titleEn: "Euthyphro", titlePt: "Eutífron", tetralogy: 1, authenticity: "genuine" },
  { tlg: "tlg002", slug: "apologia", titleGrc: "Ἀπολογία Σωκράτους", titleEn: "Apology", titlePt: "Apologia de Sócrates", tetralogy: 1, authenticity: "genuine" },
  { tlg: "tlg003", slug: "criton", titleGrc: "Κρίτων", titleEn: "Crito", titlePt: "Críton", tetralogy: 1, authenticity: "genuine" },
  { tlg: "tlg004", slug: "fedon", titleGrc: "Φαίδων", titleEn: "Phaedo", titlePt: "Fédon", tetralogy: 1, authenticity: "genuine" },

  // Tetralogia II — linguagem e conhecimento
  { tlg: "tlg005", slug: "cratilo", titleGrc: "Κρατύλος", titleEn: "Cratylus", titlePt: "Crátilo", tetralogy: 2, authenticity: "genuine" },
  { tlg: "tlg006", slug: "teeteto", titleGrc: "Θεαίτητος", titleEn: "Theaetetus", titlePt: "Teeteto", tetralogy: 2, authenticity: "genuine" },
  { tlg: "tlg007", slug: "sofista", titleGrc: "Σοφιστής", titleEn: "Sophist", titlePt: "Sofista", tetralogy: 2, authenticity: "genuine" },
  { tlg: "tlg008", slug: "politico", titleGrc: "Πολιτικός", titleEn: "Statesman", titlePt: "Político", tetralogy: 2, authenticity: "genuine" },

  // Tetralogia III — dialética, prazer e amor
  { tlg: "tlg009", slug: "parmenides", titleGrc: "Παρμενίδης", titleEn: "Parmenides", titlePt: "Parmênides", tetralogy: 3, authenticity: "genuine" },
  { tlg: "tlg010", slug: "filebo", titleGrc: "Φίληβος", titleEn: "Philebus", titlePt: "Filebo", tetralogy: 3, authenticity: "genuine" },
  { tlg: "tlg011", slug: "banquete", titleGrc: "Συμπόσιον", titleEn: "Symposium", titlePt: "O Banquete", tetralogy: 3, authenticity: "genuine" },
  { tlg: "tlg012", slug: "fedro", titleGrc: "Φαῖδρος", titleEn: "Phaedrus", titlePt: "Fedro", tetralogy: 3, authenticity: "genuine" },

  // Tetralogia IV
  { tlg: "tlg013", slug: "alcibiades-i", titleGrc: "Ἀλκιβιάδης Αʹ", titleEn: "Alcibiades I", titlePt: "Alcibíades I", tetralogy: 4, authenticity: "disputed" },
  { tlg: "tlg014", slug: "alcibiades-ii", titleGrc: "Ἀλκιβιάδης Βʹ", titleEn: "Alcibiades II", titlePt: "Alcibíades II", tetralogy: 4, authenticity: "spurious" },
  { tlg: "tlg015", slug: "hiparco", titleGrc: "Ἵππαρχος", titleEn: "Hipparchus", titlePt: "Hiparco", tetralogy: 4, authenticity: "spurious" },
  { tlg: "tlg016", slug: "os-rivais", titleGrc: "Ἐρασταί", titleEn: "Lovers", titlePt: "Os Rivais", tetralogy: 4, authenticity: "spurious" },

  // Tetralogia V
  { tlg: "tlg017", slug: "teages", titleGrc: "Θεάγης", titleEn: "Theages", titlePt: "Teages", tetralogy: 5, authenticity: "spurious" },
  { tlg: "tlg018", slug: "carmides", titleGrc: "Χαρμίδης", titleEn: "Charmides", titlePt: "Cármides", tetralogy: 5, authenticity: "genuine" },
  { tlg: "tlg019", slug: "laques", titleGrc: "Λάχης", titleEn: "Laches", titlePt: "Laques", tetralogy: 5, authenticity: "genuine" },
  { tlg: "tlg020", slug: "lisis", titleGrc: "Λύσις", titleEn: "Lysis", titlePt: "Lísis", tetralogy: 5, authenticity: "genuine" },

  // Tetralogia VI — os grandes diálogos sofísticos
  { tlg: "tlg021", slug: "eutidemo", titleGrc: "Εὐθύδημος", titleEn: "Euthydemus", titlePt: "Eutidemo", tetralogy: 6, authenticity: "genuine" },
  { tlg: "tlg022", slug: "protagoras", titleGrc: "Πρωταγόρας", titleEn: "Protagoras", titlePt: "Protágoras", tetralogy: 6, authenticity: "genuine" },
  { tlg: "tlg023", slug: "gorgias", titleGrc: "Γοργίας", titleEn: "Gorgias", titlePt: "Górgias", tetralogy: 6, authenticity: "genuine" },
  { tlg: "tlg024", slug: "menon", titleGrc: "Μένων", titleEn: "Meno", titlePt: "Mênon", tetralogy: 6, authenticity: "genuine" },

  // Tetralogia VII
  { tlg: "tlg025", slug: "hipias-maior", titleGrc: "Ἱππίας μείζων", titleEn: "Greater Hippias", titlePt: "Hípias Maior", tetralogy: 7, authenticity: "disputed" },
  { tlg: "tlg026", slug: "hipias-menor", titleGrc: "Ἱππίας ἐλάττων", titleEn: "Lesser Hippias", titlePt: "Hípias Menor", tetralogy: 7, authenticity: "genuine" },
  { tlg: "tlg027", slug: "ion", titleGrc: "Ἴων", titleEn: "Ion", titlePt: "Íon", tetralogy: 7, authenticity: "genuine" },
  { tlg: "tlg028", slug: "menexeno", titleGrc: "Μενέξενος", titleEn: "Menexenus", titlePt: "Menexeno", tetralogy: 7, authenticity: "genuine" },

  // Tetralogia VIII — a República e a cosmologia
  { tlg: "tlg029", slug: "clitofonte", titleGrc: "Κλειτοφῶν", titleEn: "Cleitophon", titlePt: "Clitofonte", tetralogy: 8, authenticity: "spurious" },
  { tlg: "tlg030", slug: "republica", titleGrc: "Πολιτεία", titleEn: "Republic", titlePt: "A República", tetralogy: 8, authenticity: "genuine" },
  { tlg: "tlg031", slug: "timeu", titleGrc: "Τίμαιος", titleEn: "Timaeus", titlePt: "Timeu", tetralogy: 8, authenticity: "genuine" },
  { tlg: "tlg032", slug: "critias", titleGrc: "Κριτίας", titleEn: "Critias", titlePt: "Crítias", tetralogy: 8, authenticity: "genuine" },

  // Tetralogia IX — a obra da velhice
  { tlg: "tlg033", slug: "minos", titleGrc: "Μίνως", titleEn: "Minos", titlePt: "Minos", tetralogy: 9, authenticity: "spurious" },
  { tlg: "tlg034", slug: "leis", titleGrc: "Νόμοι", titleEn: "Laws", titlePt: "As Leis", tetralogy: 9, authenticity: "genuine" },
  { tlg: "tlg035", slug: "epinomis", titleGrc: "Ἐπινομίς", titleEn: "Epinomis", titlePt: "Epínomis", tetralogy: 9, authenticity: "spurious" },
  { tlg: "tlg036", slug: "cartas", titleGrc: "Ἐπιστολαί", titleEn: "Letters", titlePt: "Cartas", tetralogy: 9, authenticity: "disputed" },
];

/** Nomes das tetralogias, usados na biblioteca para agrupar e colorir. */
export const TETRALOGY_NAMES: Record<number, string> = {
  1: "I — O julgamento de Sócrates",
  2: "II — Linguagem e conhecimento",
  3: "III — Dialética, prazer e amor",
  4: "IV — Alcibíades",
  5: "V — Virtudes socráticas",
  6: "VI — Contra os sofistas",
  7: "VII — Beleza e inspiração",
  8: "VIII — A cidade e o cosmos",
  9: "IX — A lei",
};

if (WORKS.length !== 36) {
  throw new Error(`Corpus deve ter 36 obras, tem ${WORKS.length}`);
}
