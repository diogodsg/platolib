# Biblioteca de Platão

O corpus completo de Platão — 36 obras — em grego, inglês e português, alinhados pela
paginação Stephanus, com destaques, notas e busca em todo o acervo. Roda localmente.

![36 diálogos agrupados pelas tetralogias de Trasilo](docs/biblioteca.png)

## Como rodar

```bash
bun install
bun run ingest      # baixa o TEI do Perseus e monta o banco (~2 min na 1ª vez)
bun run server      # API em :5178
bun run web         # leitor em :5177
```

Para acrescentar o português do Nunes (opcional, demorado — baixa e OCRa ~3.500 páginas):

```bash
BIB_OCR_TOOLS=/caminho/para/tesseract bun run ingest:pt
```

E as traduções geradas por IA (rápido, o texto já está no repositório):

```bash
bun run ingest:ia
```

Requer tesseract 5 com os modelos `por` de `tessdata_best`. `BIB_OCR_TOOLS` aponta para um
prefixo contendo `usr/bin/tesseract`, `usr/lib` e `usr/share/tessdata` — útil quando não se
pode instalar no sistema.

Abra <http://localhost:5177>.

Para uso normal, sem os dois processos:

```bash
bun run build && bun run start   # tudo em :5178
```

## O que ele faz

![Eutífron 2a nas quatro edições](docs/quatro-colunas.png)

**Leitura paralela.** Até quatro colunas lado a lado, travadas pela seção Stephanus, com o
nome de cada tradução no topo. Mais de uma tradução por idioma é suportada: o Eutífron tem
a de Carlos Alberto Nunes e uma gerada por IA, e a coluna gerada leva o selo `IA`.
Entre grego e inglês não há heurística nenhuma: o Perseus marca
`<milestone unit="section" resp="Stephanus" n="514a"/>` nas duas edições, então o paralelo é
uma junção por chave — a *República* dá 1355 seções em grego e 1355 em inglês. O português é
o caso difícil, e está descrito no fim.

**Destaques e notas.** Selecione um trecho e escolha uma cor. As anotações são ancoradas na
seção Stephanus, não em posição de página, então sobrevivem à troca de edição e podem ser
citadas como `A República 514a`.

**Busca sem acento.** `δικαιοσυνη` encontra `δικαιοσύνη`, e também as formas flexionadas
como `δικαιοσύνῃ`. O resultado vem citado em Stephanus e com a acentuação original.

**Autenticidade visível.** A borda da capa distingue o que a crítica considera autêntico
(sólida), duvidoso (tracejada) e espúrio (pontilhada) — o Hiparco não é apresentado no mesmo
pé que o Fédon. As cores agrupam as nove tetralogias de Trasilo.

## Atalhos

| Tecla | Ação |
|---|---|
| `P` | mostra ou esconde a coluna em grego |
| `B` | mostra ou esconde a barra de destaques |
| `Esc` | fecha o que estiver aberto |

## Arquitetura

```
src/ingest/    baixa o TEI do Perseus, converte, popula o SQLite — roda uma vez
src/ingest/pt/ OCR posicional dos scans do Nunes e alinhamento Stephanus
src/db/       esquema e normalização para busca
src/server/   API Hono sobre o SQLite
src/shared/   tipos usados pela API e pelo leitor
web/          o leitor (React 19, Vite 8, Tailwind 4)
data/         TEI em cache e platao.db (fora do git)
```

O ponto de todo o desenho está em `src/db/schema.sql`: `section` pertence à **obra**, não à
edição. É o que torna o paralelo, a anotação entre idiomas e a citação canônica consequências
do modelo em vez de recursos a implementar.

As decisões contraintuitivas estão documentadas onde importam: `src/ingest/build.ts` explica
por que a espinha é a união das edições e não a interseção, `src/db/normalize.ts` por que
existe uma coluna de busca separada, e `src/ingest/pt/stephanus.ts` por que o alinhamento do
português não confia no OCR que o alimenta.

## Fontes

- **Grego** — edição de John Burnet, via [Perseus Digital Library](https://github.com/PerseusDL/canonical-greekLit) (`tlg0059`)
- **Inglês** — Loeb Classical Library: Paul Shorey (*República*), W.R.M. Lamb e H.N. Fowler
  (demais), via Perseus

Ambas sob CC BY-SA 3.0, Trustees of Tufts University.

## Tradução gerada por IA

O Eutífron tem uma quarta coluna: uma tradução do grego de Burnet feita por modelo de
linguagem, com a Loeb de Fowler como apoio. Está em `src/ingest/ia/eutifron.ts`, seção por
seção, com as escolhas de vocabulário documentadas no topo do arquivo.

Ela é marcada como gerada **no dado**, não só na interface: a coluna `edition.generated`
vale 1, de modo que quem consultar o banco direto veja o que está lendo. Na tela, a coluna
leva o selo `IA` ao lado do idioma.

Não é tradução de helenista, e não pretende substituir uma. Serve para comparar: ler o
grego, a Loeb, o Nunes e uma quarta leitura ao mesmo tempo, na mesma seção Stephanus.

## Português — como foi reconstruído

A tradução de Carlos Alberto Nunes (ed. UFPA) existe só como digitalização: os PDFs não têm
camada de texto, e o OCR publicado no Archive.org está corrompido (`guando` por *quando*,
`bomem` por *homem*). Pior que os erros de letra, porém, é que aquele OCR **achata a página
numa coluna só** — e é na margem esquerda que a edição imprime a referência Stephanus, sem a
qual o português não entraria na visão paralela.

O `ingest:pt` refaz o OCR com atenção à posição. Em resumo:

1. Renderiza as páginas a 300 dpi e roda tesseract em modo **hOCR**, que devolve a caixa de
   cada palavra.
2. Descarta as páginas ilegíveis — os volumes trazem estampas em meio-tom a cada caderno, e
   o OCR encontra centenas de "palavras" na trama. A confiança separa isso sem ambiguidade:
   texto fica em torno de 85, estampa entre 15 e 30.
3. Separa marginália de corpo por geometria: o marcador Stephanus está sempre à esquerda e
   **destacado por um vão** muito maior que um espaço entre palavras.
4. Acha as folhas de rosto — cada diálogo abre com uma página quase vazia, de cinco a doze
   linhas contra as quarenta de uma cheia, trazendo título, subtítulo e personagens. É o que
   dá a fronteira **exata** entre diálogos, em vez de estimada.
5. Alinha contra a lista verdadeira de seções, que já veio do grego.

O passo 5 é o que faz a coisa funcionar. Ler `451a` na borda de um scan é frágil — sai
`Í151a`. Mas não precisamos ler: já sabemos que a República tem 1355 seções de 327a a 621d.
O problema vira "onde, no texto português, cai cada seção que já sabemos existir", que é
alinhamento de sequências contra referência conhecida e absorve erro de OCR com folga.

**Qualidade, medida:** as 36 obras têm português, cobrindo **96,5% das seções** (8.251 de
8.552). Dessas, **80% têm âncora lida** da margem; as demais têm a posição interpolada entre
as vizinhas e aparecem no leitor marcadas como *limite estimado*.

A qualidade acompanha a da digitalização: os volumes escaneados em tons de cinza chegam a
90% de âncoras, e a *República* — bitonal de 200 dpi, o pior do acervo — fica em 60%.

**Aberturas:** 29 dos 36 diálogos começam exatamente na primeira seção da obra. Os outros
sete começam uma ou duas seções adiante — o texto é o certo, só o rótulo Stephanus está
adiantado. Nenhum abre com o diálogo anterior, que era o defeito antes das folhas de rosto.

Seções fora do intervalo ancorado não recebem texto nenhum, e o leitor diz "esta edição não
cobre X". É deliberado: uma referência Stephanus apontando para o texto errado é pior que
uma lacuna declarada, porque a lacuna o leitor vê e o erro não.

Nota legal: Nunes morreu em 1983 e está protegido no Brasil até 2054. Para uso pessoal e
self-hosted não há problema; publicar seria outra conversa. Por isso o `ingest:pt` é um passo
separado e opcional, e a licença gravada na edição diz o que ela é.
# platolib
