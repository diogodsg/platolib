# Biblioteca de Platão — Design

**Data:** 2026-08-30
**Status:** implementado — v1 (grego e inglês) e fase 2 (português)

## Objetivo

Biblioteca de leitura self-hosted com o corpus completo de Platão, permitindo ler cada
diálogo em grego e em tradução, lado a lado, com destaques e notas pessoais e busca em
todo o acervo. Uso pessoal, uma única pessoa, sem contas.

## Decisões que moldam o projeto

### A paginação Stephanus é a espinha dorsal

Platão é citado universalmente por página e seção de Stephanus (`República 359d`), não por
página de edição. O Perseus publica o TEI com esses marcadores explícitos:

```xml
<milestone unit="section" resp="Stephanus" n="327a"/>
```

Verificado empiricamente na *República*: **1355 seções no grego e 1355 no inglês**. O
alinhamento entre edições, portanto, não exige heurística nem alinhamento estatístico —
é uma junção por chave. Essa é a decisão central da qual todo o resto decorre.

### Fontes

| Edição | Fonte | Cobertura | Situação |
|---|---|---|---|
| Grego (Burnet) | Perseus `canonical-greekLit`, `tlg0059`, `perseus-grc1/2` | 36/36 | pronto |
| Inglês (Loeb) | Perseus, `perseus-eng2`, trad. Shorey/Lamb/Fowler | 36/36 | pronto |
| Português (Nunes) | Scans UFPA / Archive.org, 9 volumes | 36/36, 96,5% das seções | pronto (fase 2) |

O português foi adiado no v1 por um motivo concreto e verificado: o PDF da UFPA é
digitalização sem camada de texto (187 caracteres em 187 páginas) e o OCR disponível no
Archive.org está corrompido (`guando` por *quando*, `bomem` por *homem*) com os números
Stephanus marginais destruídos (`Slóa`, `Ss2da`). Os números que sobrevivem no OCR são as
páginas do livro impresso, não Stephanus.

A fase 2 o recuperou refazendo o OCR com atenção à posição — descrito adiante. A previsão
feita aqui, de que o caminho seria alinhamento semântico contra o inglês, estava errada: o
que funcionou foi ler a marginália com coordenadas e alinhar contra a lista de seções que o
grego já fornecia.

Nota legal: grego e Loeb do Perseus são redistribuíveis. Carlos Alberto Nunes morreu em 1983
e está protegido no Brasil até 2054 — o que é irrelevante aqui porque a aplicação é
self-hosted e de uso pessoal, mas impede publicação futura.

### As 36 obras seguem as tetralogias de Trasilo

A numeração `tlg001`–`tlg036` do Perseus corresponde exatamente ao arranjo canônico em 9
tetralogias de 4 diálogos. Isso dá agrupamento e cor de capa sem inventar taxonomia.

## Arquitetura

Aplicação web local em três peças de responsabilidade isolada:

- **`src/ingest/`** — offline, roda uma vez. Baixa TEI, converte, popula o SQLite. Não é
  parte da aplicação em execução.
- **`src/server/`** — API de leitura sobre o SQLite e CRUD de anotações. Não conhece TEI.
- **`web/`** — o leitor. Só fala HTTP com o servidor.

### Stack

| Camada | Tecnologia |
|---|---|
| Runtime | Bun 1.2 (`bun:sqlite` nativo, FTS5, TS sem build) |
| API | Hono 4 |
| Front | React 19 + Vite 8 + TypeScript |
| Dados no cliente | TanStack Query 5 |
| Estilo | Tailwind 4 |
| Rotas | React Router 7 |

Sem Electron: o navegador basta para uso local e mantém a opção de hospedar num servidor
privado depois sem reescrever.

## Modelo de dados

`section` é compartilhada entre edições — não duplicada por idioma. É o que torna o
paralelo e a anotação entre idiomas triviais.

```sql
work(id, tlg_id, slug, title_grc, title_en, title_pt, tetralogy, seq)
edition(id, work_id, lang, translator, source, license)
section(id, work_id, stephanus, page, letter, seq)
block(id, section_id, edition_id, seq, speaker, html, plain, search, notes, approx)
annotation(id, section_id, edition_id, anchor_start, anchor_end,
           quote, color, note, created_at, updated_at)
reading_state(work_id, edition_id, last_section_id, pct, status)
block_fts  -- FTS5 sobre block.search
```

Consequências:

- Visão paralela é `WHERE section_id = ?`.
- Um destaque feito no inglês fica localizável na mesma seção do grego.
- Trocar de tradução preserva a posição de leitura.
- `speaker` vem de `<said who="#Σωκράτης">`, então o leitor mostra os interlocutores.

## Ingestão

Para cada uma das 36 obras, baixa as duas edições, transforma cada
`<milestone unit="section">` em fronteira de `section` e o conteúdo entre marcadores em
`block`, preservando falante e notas de rodapé da Loeb.

**A espinha é a união, não a interseção.** O desenho original mandava abortar quando a
contagem de seções divergisse entre edições. A implementação mostrou que isso estava errado:
32 das 36 obras casam exatamente, mas quatro divergem por uma seção — sempre com o grego
tendo uma a mais.

| Obra | Seção ausente no inglês |
|---|---|
| Banquete | 181b |
| Protágoras | 332c |
| Hípias Maior | 302d |
| Íon | 539d |

Verificado no TEI bruto: não é falha do parser, é lacuna da fonte — o inglês do Íon pula de
539c para 539e. Abortar custaria quatro diálogos; usar o inglês como espinha descartaria
texto grego que existe. A união preserva tudo e registra qual edição não cobre qual seção,
e o leitor mostra isso explicitamente em vez de fingir que a seção não existe.

## Interface

Três telas, espelhando as referências fornecidas.

**Biblioteca** — grid de 36 capas, busca no topo, percentual de progresso e selo de
concluído. Como os diálogos não têm capa, são geradas capas tipográficas determinísticas
com título em grego e português, coloridas por tetralogia.

**Leitor** — número Stephanus na margem como em edição crítica, falantes identificados,
sidebar esquerda com destaques e notas filtráveis, toolbar flutuante na seleção com cores e
nota.

**Paralelo** — colunas travadas por `section_id`; o leitor aceita qualquer combinação das
três edições, não modos fixos.

**Busca** — FTS5 sobre todas as obras e edições, resultado citado em Stephanus e clicável
direto para o ponto.

### Acentuação grega na busca

O tokenizador `unicode61` do SQLite **não remove diacríticos gregos** em ajuste algum:
`remove_diacritics=2` converte `café`→`cafe` mas deixa `δικαιοσύνη` intacto. Sem tratamento,
buscar em grego exigiria digitar os acentos politônicos exatos.

A solução é uma coluna `block.search` — cópia de `plain` sem acentos e em minúsculas — que é
o que vai ao índice; a consulta é normalizada do mesmo jeito. O detalhe que a torna exata:
a normalização é feita **caractere a caractere e preserva o comprimento**, porque toda letra
grega precomposta decompõe em uma única letra base mais marcas. Assim os deslocamentos do
índice casam 1:1 com o texto legível, e um trecho encontrado sem acento é recortado do texto
acentuado pela mesma posição. A ingestão falha alto se essa igualdade de comprimento quebrar.

## Fase 2 — o português (implementada)

A tradução de Carlos Alberto Nunes entrou como terceira edição. O que a tornou possível
não foi consertar o OCR existente, mas refazê-lo com atenção à **posição** de cada palavra.

### Por que refazer o OCR

O OCR do Archive.org foi feito sobre scans bitonais de 200 dpi e saiu corrompido, mas o
dano decisivo é outro: ele achata a página numa coluna única de texto, destruindo a
marginália. E é na margem esquerda que a edição da UFPA imprime a referência Stephanus.

O tesseract 5.5 com modelos `tessdata_best`, em saída hOCR, devolve a caixa de cada
palavra. Com a coordenada x dá para separar margem de corpo — exatamente a informação
que o OCR antigo jogou fora.

### O alinhamento não confia no OCR da margem

Ler caracteres isolados na borda de um livro digitalizado é intrinsecamente frágil:
`451a` sai como `Í151a`. A saída foi inverter o problema. A sequência verdadeira de
seções já está no banco, vinda do TEI grego — sabemos que a República vai de 327a a 621d,
seção por seção. Então não se trata de *ler* a margem, e sim de descobrir **onde, no texto
português, cai cada seção que já sabemos existir**.

Isso é alinhamento de sequências contra uma referência conhecida, resolvido por programação
dinâmica com folga livre nas pontas. Absorve erro de OCR com margem larga.

### O que a implementação descobriu

Quatro achados mudaram o resultado, todos verificados nos dados e não supostos:

| Achado | Efeito |
|---|---|
| Palavras comuns viravam números de página (`q`→9, `u`→0 faziam de "que" a página 90) | Centenas de marcadores falsos; corrigido exigindo que metade dos caracteres já seja dígito |
| A confiança do OCR separa texto de sujeira sem ambiguidade (mediana 95 contra 0–40) | Filtro de manchas lidas como letra |
| O volume traz estampas em meio-tom a cada caderno | 26 páginas de puro ruído descartadas por confiança |
| `E` maiúsculo isolado é a conjunção portuguesa, não a letra Stephanus (350 contra ~190 de cada letra real) | Entrou como evidência fraca em vez de âncora |

### Qualidade, medida

As 36 obras têm português, cobrindo **96,5% das seções** (8.251 de 8.552), das quais **80%
com âncora lida** da margem. **29 dos 36 diálogos abrem exatamente** na primeira seção; os
outros sete abrem uma ou duas seções adiante, com o texto certo e o rótulo adiantado. As demais são interpoladas entre as vizinhas e gravadas com
`block.approx = 1`, que o leitor exibe como "limite estimado".

A qualidade acompanha a da digitalização: volumes em tons de cinza chegam a 90% de âncoras,
e a *República*, bitonal de 200 dpi, fica em 60%.

### Onde um volume traz vários diálogos

A fronteira entre diálogos consecutivos é estimada, e é a parte mais frágil do pipeline.
Cada marcador com número vota nas obras cuja faixa Stephanus o contém; o voto ambíguo vale
menos mas não é descartado, porque descartá-lo apagaria obras de faixa encaixada — a do
Hípias Maior (281–304) está inteiramente dentro da do Eutidemo (271–307) e não tem nenhuma
página exclusivamente sua.

Cada obra é localizada pelo **pico** dos seus votos, não pela extensão: a posição é o que o
voto estima bem, enquanto a extensão vem do número de seções, que já conhecemos. As
fronteiras saem repartidas entre picos consecutivos na proporção do tamanho de cada obra, o
que as torna crescentes por construção — uma versão anterior, baseada em extensões, produzia
trechos invertidos e fazia o Crítias desaparecer.

Isso resolvia a ordem e a escala, mas não a fronteira: as primeiras seções de vários
diálogos traziam o fim do anterior. O que resolveu foi um sinal que estava na página o tempo
todo — **a folha de rosto**.

Cada diálogo abre com uma página quase vazia, de cinco a doze linhas contra as quarenta de
uma cheia, com título, subtítulo e lista de personagens. Não é o corpo da letra que a
distingue (medi: o título sai pouco maior que o texto), é a escassez. Onde ela é encontrada,
a fronteira deixa de ser estimada e passa a ser lida, e 29 dos 36 diálogos passaram a abrir
na seção correta.

Três detalhes tornaram a detecção confiável, todos descobertos falhando:

| Problema | Correção |
|---|---|
| `isReadable` exige 25 palavras para descartar estampas, e uma folha de rosto tem menos | A detecção recebe todas as páginas, não só as legíveis |
| A capa do volume também é esparsa e lista todos os diálogos | Rejeita-se página que cite mais de uma obra |
| Os personagens dão nome a outras obras — a folha do Timeu lista "Crítias" | O título é procurado só antes de "Personagens:" |

A edição ainda grafa vários títulos de forma própria — "Fedão", "Laquete", "Líside",
"Eutifrone", "Teagenes" —, registradas como variantes em `titlepage.ts`.

Duas tentativas de corrigir foram medidas e revertidas, por piorarem o conjunto:

| Tentativa | Resultado |
|---|---|
| Detectar fronteira pela queda da numeração, em vez de votação | Números mal lidos quebram a monotonicidade; 2 de 11 diálogos identificados |
| Encadear — cada diálogo começa onde o anterior terminou | A folga de cauda invadia o seguinte; o Banquete perdia a primeira metade e a cobertura caía de 95,9% para 93,7% |

Seções fora do intervalo ancorado não recebem texto. É deliberado: uma referência Stephanus
apontando para o texto errado é pior que uma lacuna declarada.

## Fora do escopo

Léxico grego com morfologia, TTS, contas de usuário e importação de EPUB próprio.

## Riscos

| Risco | Mitigação |
|---|---|
| Alguma obra viola o invariante grc==eng | Ingestão falha alto e registra a obra; ela entra sem paralelo |
| Offsets de anotação quebram se o parser mudar | `annotation.quote` guarda o texto citado, permitindo reancorar |
| Perseus fora do ar | TEI fica em cache em `data/raw/`, ingestão é reproduzível offline |
