/**
 * Tradução do Eutífron para o português, feita do grego de Burnet com a Loeb de
 * Fowler como apoio.
 *
 * Gerada por modelo de linguagem (Claude, Opus 5) — não é tradução de um
 * helenista, e a edição fica marcada como `generated` no banco, de modo que a
 * interface possa dizê-lo.
 *
 * Segue as fronteiras de seção do GREGO, não do inglês. As duas divergem: a
 * Loeb corta 2b alguns termos depois de Burnet, no meio da fala do Eutífron. Um
 * corte no meio de uma frase é preservado, porque é assim que a paginação
 * Stephanus cai — e é o que permite ler as colunas lado a lado.
 *
 * Escolhas de vocabulário, para consistência ao longo do diálogo:
 *   ὅσιον / ἀνόσιον   pio / ímpio
 *   εὐσεβές / ἀσεβές  devoto / irreverente
 *   δίκη / γραφή      causa / denúncia
 *   τὸ δαιμόνιον      o sinal divino
 *   εἶδος / ἰδέα      forma
 *
 * Onde Burnet e Fowler divergem, segue-se Burnet, que é a fonte declarada.
 * Dois pontos em que a primeira versão seguira o inglês por descuido:
 *
 *   12b  Burnet tem `οὐκ ἐθέλει νεικεῖν` (3ª pessoa, "censurar"); Fowler traz
 *        "thou wilt not name" (2ª pessoa, outro verbo), pela variante
 *        `ἐθέλεις εἰπεῖν`.
 *   11b  Burnet tem `τοῦ ἡμετέρου προγόνου` — "do NOSSO antepassado"; Fowler
 *        normaliza para "my ancestor".
 */

export const EUTIFRON: Record<string, string> = {
  "2a": `Eutífron — Que novidade é essa, Sócrates, que te fez abandonar teus passatempos no Liceu para vir passar o tempo aqui, junto ao pórtico do rei-arconte? Não me digas que também tens, como eu, alguma causa diante do rei.

Sócrates — Os atenienses, Eutífron, não chamam a isso causa, mas denúncia.`,

  "2b": `Eutífron — Que dizes? Alguém te denunciou, ao que parece; pois o contrário eu não suporia, que fosses tu a denunciar outro.

Sócrates — De fato, não.

Eutífron — Mas então outro te denunciou?

Sócrates — Exatamente.

Eutífron — E quem é ele?

Sócrates — Nem eu próprio o conheço bem, Eutífron. Parece-me um rapaz sem nome conhecido. Chamam-no, creio, Meleto, e é do demo de Piteia — se é que te vem à lembrança algum Meleto de Piteia, de cabelo escorrido, barba rala e nariz adunco.

Eutífron — Não me ocorre, Sócrates. Mas que denúncia`,

  "2c": `é essa que ele moveu contra ti?

Sócrates — Qual? Não é denúncia de gente vulgar, a meu ver: não é coisa de pouca monta que, sendo tão moço, tenha compreendido assunto de tal importância. Pois ele sabe, segundo diz, de que modo os jovens se corrompem e quem são os que os corrompem. Deve ser algum sábio; e, tendo percebido a minha ignorância, que corrompe os de sua idade, vem acusar-me diante da cidade como quem se queixa à mãe. Parece-me, aliás, o único entre os homens públicos`,

  "2d": `a começar pelo caminho certo, pois é certo cuidar primeiro dos jovens, para que se tornem os melhores possíveis, assim como é natural que o bom lavrador cuide primeiro das plantas novas e só depois das outras. E assim Meleto, talvez, primeiro`,

  "3a": `nos arranque a nós, que estragamos os rebentos dos jovens, como ele diz; depois disso, tratando dos mais velhos, é claro que virá a ser para a cidade a causa dos maiores e mais numerosos bens — ao menos é o que se espera de quem começa por semelhante princípio.

Eutífron — Quisera eu que assim fosse, Sócrates, mas receio que se dê o contrário. Pois me parece que ele começa a fazer mal à cidade pela própria lareira, ao tentar prejudicar-te. Dize-me: que é que fazes, segundo ele, para corromper os jovens?`,

  "3b": `Sócrates — Coisas absurdas, meu caro, assim ouvidas de repente. Diz que sou um fabricante de deuses, e foi por eu fabricar deuses novos e não reconhecer os antigos que me denunciou — por causa desses mesmos antigos, como ele diz.

Eutífron — Compreendo, Sócrates: é porque afirmas que o sinal divino te sobrevém a cada momento. Foi como inovador em matéria religiosa que ele redigiu essa denúncia, e é para caluniar-te que vai ao tribunal, sabendo que tais coisas caem bem no ouvido da maioria. Também de mim,`,

  "3c": `quando digo alguma coisa na assembleia a respeito do divino, predizendo-lhes o futuro, riem-se como de um louco — e no entanto nada do que anunciei deixou de ser verdade. Mesmo assim têm inveja de todos nós que somos assim. Mas não convém dar-lhes atenção nenhuma: é ir-lhes ao encontro.

Sócrates — Caro Eutífron, ser objeto de riso talvez não seja nada. Aos atenienses, ao que me parece, pouco se lhes dá que alguém seja tido por hábil, contanto que não ensine a outros a sua sabedoria; mas àquele que julgam tornar outros`,

  "3d": `semelhantes a si, esse os irrita, seja por inveja, como dizes, seja por outro motivo qualquer.

Eutífron — Quanto a isso, não tenho nenhuma vontade de experimentar como se dispõem a meu respeito.

Sócrates — É que tu talvez pareças reservado, pouco disposto a ensinar a tua sabedoria. Eu, ao contrário, receio que, por amor aos homens, lhes pareça que derramo a torto e a direito tudo quanto tenho para dizer a qualquer um — não só sem cobrar nada, mas de bom grado pagando eu mesmo, se alguém quisesse ouvir-me. Ora, se, como eu dizia agora há pouco, fossem rir-se de mim como`,

  "3e": `dizes que fazem contigo, não seria nada desagradável passar o tempo no tribunal entre brincadeiras e risadas. Mas se falarem a sério, aí já não se sabe onde isso vai dar — a não ser vós, os adivinhos.

Eutífron — Talvez não dê em nada, Sócrates: hás de conduzir a tua causa como convém, e eu, penso, a minha.

Sócrates — E qual é a tua causa, Eutífron? És o acusado ou o acusador?

Eutífron — O acusador.

Sócrates — De quem?`,

  "4a": `Eutífron — De alguém que, por eu o acusar, me faz parecer louco.

Sócrates — Como assim? Persegues alguém que voa?

Eutífron — Muito lhe falta para voar, pois é homem já bastante idoso.

Sócrates — Quem é ele?

Eutífron — Meu próprio pai.

Sócrates — Teu pai, meu caro?

Eutífron — Sem dúvida.

Sócrates — E qual é a acusação? De que trata a causa?

Eutífron — De homicídio, Sócrates.

Sócrates — Por Héracles! De certo, Eutífron, a maioria ignora onde está aqui o acerto; pois não creio que a qualquer um caiba`,

  "4b": `praticar isso corretamente, mas apenas a quem já esteja bem adiantado em sabedoria.

Eutífron — Bem adiantado, por Zeus, Sócrates.

Sócrates — E o morto pela mão de teu pai era da família? Mas é claro que sim: não irias processá-lo por homicídio em nome de um estranho.

Eutífron — É ridículo, Sócrates, que julgues fazer alguma diferença ser o morto estranho ou da família, e não vejas que só se deve atentar a isto: se quem matou matou com justiça ou não. Se com justiça, deixá-lo; se não, processá-lo, ainda que o matador partilhe`,

  "4c": `contigo a lareira e a mesa. Pois a mácula é a mesma, se convives sabendo com um tal homem e não purificas a ti e a ele levando-o a juízo. O morto, no caso, era um jornaleiro meu; quando lavrávamos em Naxos, trabalhava lá a nosso soldo. Embriagou-se, encolerizou-se com um de nossos escravos e degolou-o. Meu pai, então, amarrou-lhe os pés e as mãos, atirou-o numa vala e mandou aqui um homem consultar o exegeta sobre o que devia`,

  "4d": `fazer. Nesse meio-tempo, descuidou-se do preso e o negligenciou, por ser um assassino e por não importar que morresse — que foi precisamente o que lhe aconteceu: de fome, de frio e das amarras, morreu antes que o mensageiro voltasse de junto do exegeta. É por isso que se indignam meu pai e o resto da família: porque, em favor de um assassino, processo meu pai por homicídio — sendo que ele nem sequer matou, dizem eles, e ainda que o tivesse matado, não se devia dar atenção a semelhante sujeito, uma vez que o morto era um assassino. Porque é ímpio,`,

  "4e": `dizem, o filho processar o pai por homicídio — mal sabendo eles, Sócrates, como se dá com o divino no tocante ao pio e ao ímpio.

Sócrates — Mas tu, por Zeus, Eutífron, julgas conhecer com tanta exatidão como se dá com as coisas divinas, e com o pio e o ímpio, que, tendo os fatos se passado como dizes, não temes, ao processar teu pai, estar tu mesmo a praticar um ato ímpio?

Eutífron — De nada eu serviria, Sócrates, nem em nada`,

  "5a": `Eutífron se distinguiria da maioria dos homens, se não soubesse com exatidão todas essas coisas.

Sócrates — Então, admirável Eutífron, o melhor para mim é tornar-me teu discípulo e, antes que venha o processo com Meleto, desafiá-lo nestes próprios termos, dizendo-lhe que também no tempo passado eu tinha em grande apreço o conhecimento das coisas divinas, e que agora, já que ele diz que erro por improvisar e inovar em matéria religiosa, tornei-me teu discípulo. "E se, Meleto", eu diria, "reconheces que Eutífron`,

  "5b": `és sábio nessas matérias, tem-me também por bem-pensante e não me leves a juízo; caso contrário, move a causa antes contra o meu mestre do que contra mim, por ele corromper os mais velhos — a mim e ao próprio pai —, a mim ensinando-me, a ele repreendendo-o e castigando-o." E se ele não se deixasse convencer, nem me livrasse da causa, nem te denunciasse em meu lugar, não poderia eu dizer no tribunal essas mesmas coisas com que o desafiei?

Eutífron — Por Zeus, Sócrates, se ele tentasse`,

  "5c": `denunciar-me, eu havia de descobrir, creio, por onde está podre, e no tribunal a conversa seria muito mais a respeito dele do que a meu respeito.

Sócrates — Pois é justamente por saber disso, caro companheiro, que desejo tornar-me teu discípulo, ciente de que nem esse Meleto nem qualquer outro parece sequer enxergar-te, ao passo que a mim enxergou com tal agudeza e facilidade que me denunciou por irreverência. Agora, então, por Zeus, dize-me aquilo que há pouco afirmavas saber com clareza: que espécie de coisa dizes ser o devoto e o irreverente,`,

  "5d": `tanto no caso do homicídio como nos demais? Ou não é o pio o mesmo que si próprio em toda ação, e o ímpio, por sua vez, contrário a todo o pio, mas semelhante a si mesmo, tendo uma forma única segundo a impiedade, tudo aquilo que venha a ser ímpio?

Eutífron — Sem dúvida alguma, Sócrates.

Sócrates — Dize, então: que afirmas ser o pio, e que, o ímpio?

Eutífron — Afirmo, pois, que o pio é o que faço agora: processar quem comete injustiça, seja em matéria de homicídio, seja em roubo de coisas sagradas, seja em qualquer outra falta do gênero — quer se trate do pai,`,

  "5e": `quer da mãe, quer de quem quer que seja; e não processar é ímpio. Repara, Sócrates, na prova cabal que te vou dar de que a lei é assim — prova que já dei a outros, de que é justo que as coisas se passem desse modo: não se deve ceder a quem age com irreverência, seja quem for. Pois os próprios homens têm Zeus por melhor e mais justo dos deuses,`,

  "6a": `e admitem que ele acorrentou o próprio pai por devorar os filhos sem justiça, e que este, por sua vez, mutilara o seu por outros motivos semelhantes. E comigo se irritam por eu processar meu pai que cometeu injustiça — contradizendo-se assim a si próprios, a respeito dos deuses e a meu respeito.

Sócrates — Será, Eutífron, que é por isto que respondo à denúncia: porque, quando alguém conta tais coisas dos deuses, eu de algum modo custo a aceitá-las? É por isso, ao que parece, que dirão que eu erro. Ora, se também a ti, que és`,

  "6b": `entendido nessas matérias, isso parece verdade, é forçoso, ao que se vê, que também nós concordemos. Que havemos de dizer, nós que confessamos nada saber a respeito? Mas dize-me, por Zeus da amizade: crês verdadeiramente que essas coisas se passaram assim?

Eutífron — E outras ainda mais espantosas, Sócrates, que a maioria desconhece.

Sócrates — E crês então que há realmente guerra entre os deuses, uns contra os outros, e ódios terríveis e combates e muitas outras coisas do gênero, como contam os poetas e como os`,

  "6c": `bons pintores ornamentaram para nós os templos — e sobretudo o manto que, nas grandes Panateneias, coberto de tais bordados, é levado à Acrópole? Havemos de dizer que isso é verdade, Eutífron?

Eutífron — Não só isso, Sócrates; como eu dizia agora há pouco, muitas outras coisas te contarei, se quiseres, a respeito do divino, com as quais bem sei que ficarás atônito ao ouvi-las.

Sócrates — Não me admiraria. Mas isso me contarás depois, com vagar. Por ora, tenta dizer com mais clareza`,

  "6d": `o que eu te perguntava agora mesmo. Pois não me ensinaste suficientemente, companheiro, quando te perguntei que coisa seria o pio: disseste-me apenas que é pio o que fazes agora, processar teu pai por homicídio.

Eutífron — E era verdade o que eu dizia, Sócrates.

Sócrates — Talvez. Mas, Eutífron, não dizes tu que muitas outras coisas também são pias?

Eutífron — E de fato são.

Sócrates — Lembra-te, então, de que não era isso que eu te pedia: ensinar-me uma ou duas dentre as muitas coisas pias, mas aquela forma mesma pela qual todas as coisas pias são pias. Pois disseste, creio, que é por uma só forma`,

  "6e": `que as coisas ímpias são ímpias e as pias, pias. Ou não te lembras?

Eutífron — Lembro-me.

Sócrates — Ensina-me, pois, que é essa forma, para que, tendo os olhos nela e servindo-me dela como modelo, eu possa dizer que é pio aquilo que, entre as tuas ações ou as de outro, com ela se pareça, e negá-lo do que não se pareça.

Eutífron — Se é assim que o queres, Sócrates, assim to direi.

Sócrates — É o que quero.

Eutífron — Pois bem: o pio é o que é caro aos deuses, e o`,

  "7a": `que não lhes é caro, ímpio.

Sócrates — Muito bem, Eutífron! Respondeste agora como eu buscava que respondesses. Se com verdade, isso ainda não sei; mas é claro que hás de me mostrar que é verdadeiro o que dizes.

Eutífron — Certamente.

Sócrates — Vamos, então: examinemos o que dizemos. O que é caro aos deuses, e o homem caro aos deuses, é pio; o que lhes é odioso, e o homem que lhes é odioso, é ímpio. Não são a mesma coisa, mas o extremo contrário: o pio e o ímpio. Não é assim?

Eutífron — É assim mesmo.

Sócrates — E parece bem dito?`,

  "7b": `Eutífron — Parece-me, Sócrates. Foi o que se disse.

Sócrates — E não se disse também, Eutífron, que os deuses se dividem em facções, e divergem entre si, e há ódio entre eles?

Eutífron — Disse-se, sim.

Sócrates — E ódios e cóleras, meu bom amigo, que espécie de divergência os produz? Examinemos assim. Se divergíssemos eu e tu a respeito de números, sobre qual dos dois é maior, a divergência a esse respeito nos faria inimigos e irados um contra o outro — ou, recorrendo ao cálculo, depressa`,

  "7c": `nos livraríamos dela?

Eutífron — Sem dúvida.

Sócrates — E se divergíssemos sobre o maior e o menor, recorrendo à medição não poríamos fim depressa à divergência?

Eutífron — É isso mesmo.

Sócrates — E recorrendo à balança, creio eu, decidiríamos a respeito do mais pesado e do mais leve?

Eutífron — Como não?

Sócrates — Mas divergindo a respeito de quê, e não podendo chegar a que decisão, nos tornaríamos inimigos e nos irritaríamos um com o outro? Talvez não o tenhas à mão; mas repara, enquanto eu falo,`,

  "7d": `se não é isto: o justo e o injusto, o belo e o feio, o bom e o mau. Não são estas as coisas a respeito das quais, divergindo e não podendo chegar a uma decisão satisfatória, nos tornamos inimigos uns dos outros, quando nos tornamos — eu, tu e todos os demais homens?

Eutífron — É essa a divergência, Sócrates, e a respeito dessas coisas.

Sócrates — E os deuses, Eutífron? Se em algo divergem, não é por essas mesmas coisas que divergiriam?

Eutífron — É de toda necessidade.`,

  "7e": `Sócrates — Logo, nobre Eutífron, também entre os deuses uns têm por justas certas coisas e outros, outras, segundo o teu argumento; e assim quanto ao belo e ao feio, ao bom e ao mau. Pois não se dividiriam em facções uns contra os outros se não divergissem a respeito disso. Não é verdade?

Eutífron — Dizes bem.

Sócrates — E não é certo que cada grupo ama aquilo que tem por belo, bom e justo, e odeia o contrário disso?

Eutífron — Sem dúvida.

Sócrates — Mas as mesmas coisas, segundo dizes, uns têm por justas`,

  "8a": `e outros por injustas — e é disputando a respeito delas que se dividem e guerreiam entre si. Não é assim?

Eutífron — É assim.

Sócrates — Então as mesmas coisas, ao que parece, são odiadas e amadas pelos deuses, e as mesmas seriam odiosas e caras aos deuses.

Eutífron — Assim parece.

Sócrates — E as mesmas coisas seriam pias e ímpias, Eutífron, por esse argumento.

Eutífron — É bem possível.

Sócrates — Então não respondeste ao que eu perguntava, admirável amigo. Pois eu não perguntava isto: o que vem a ser ao mesmo tempo pio e ímpio. Ora, o que é caro aos deuses é também odioso aos deuses, ao que parece.`,

  "8b": `De modo que, Eutífron, no que agora fazes, castigando teu pai, nada há de espantoso em que, agindo assim, faças o que é caro a Zeus mas odioso a Crono e a Urano, e caro a Hefesto mas odioso a Hera — e o mesmo quanto a qualquer outro deus que divirja de outro a esse respeito.

Eutífron — Mas penso, Sócrates, que ao menos nisto nenhum deus diverge de outro: em que deva pagar a pena aquele que mata alguém injustamente.

Sócrates — Como assim? E entre os homens, Eutífron, já ouviste alguém`,

  "8c": `disputar que quem mata injustamente, ou faz injustamente qualquer outra coisa, não deva pagar a pena?

Eutífron — Ao contrário: não param de disputar isso, tanto alhures como nos tribunais. Pois, cometendo as maiores injustiças, tudo fazem e dizem para escapar à pena.

Sócrates — E admitem, Eutífron, que cometeram injustiça, e, admitindo-o, dizem ainda assim que não devem pagar a pena?

Eutífron — Isso, de modo nenhum.

Sócrates — Logo, não é tudo que fazem e dizem. Pois isto, creio, não ousam dizer nem disputar: que, se`,

  "8d": `cometeram injustiça, não devam pagar a pena. Antes, penso, negam que a tenham cometido. Não é assim?

Eutífron — Dizes a verdade.

Sócrates — Então não é aquilo que disputam, que o injusto não deva pagar a pena; mas disputam talvez isto: quem é o injusto, e o que fez, e quando.

Eutífron — Dizes a verdade.

Sócrates — E não é o mesmo que se passa com os deuses, se de fato se dividem em facções a respeito do justo e do injusto, como diz o teu argumento, uns afirmando que os outros cometem injustiça e outros negando-o? Pois aquilo, admirável amigo, nenhum deles ousa dizer, nem deus nem`,

  "8e": `homem: que o injusto não deva pagar a pena.

Eutífron — Sim, nisso dizes a verdade, Sócrates, ao menos no essencial.

Sócrates — Mas creio, Eutífron, que os que disputam disputam a respeito de cada ato praticado, tanto homens como deuses, se é que os deuses disputam: divergindo a respeito de certa ação, uns dizem que foi praticada com justiça, outros, que sem ela. Não é assim?

Eutífron — Exatamente.`,

  "9a": `Sócrates — Vamos, pois, caro Eutífron: ensina-me também a mim, para que eu me torne mais sábio, que prova tens de que todos os deuses julgam ter morrido injustamente aquele que, sendo jornaleiro, tornou-se assassino, foi amarrado pelo senhor do morto e pereceu por causa das amarras antes que quem o amarrou soubesse dos exegetas o que devia fazer com ele — e de que, em favor de um tal homem, é correto que o filho processe o pai e o acuse de homicídio. Vamos: tenta mostrar-me`,

  "9b": `com clareza que todos os deuses, mais que tudo, julgam correta essa ação. Se mo mostrares suficientemente, jamais cessarei de louvar a tua sabedoria.

Eutífron — Talvez não seja obra pequena, Sócrates, ainda que eu bem pudesse demonstrar-to com toda a clareza.

Sócrates — Entendo: é que te pareço mais duro de entendimento que os juízes, já que a eles, é claro, hás de mostrar que tais atos são injustos e que todos os deuses os odeiam.

Eutífron — Com toda a clareza, Sócrates, contanto que me escutem falar.`,

  "9c": `Sócrates — Hão de escutar, se lhes parecer que falas bem. Mas, enquanto falavas, ocorreu-me isto, e comigo mesmo o examino: ainda que Eutífron me demonstrasse do modo mais cabal que todos os deuses julgam injusta uma tal morte, que teria eu aprendido de Eutífron sobre o que vem a ser o pio e o ímpio? Pois esse ato seria, ao que parece, odioso aos deuses. Só que não foi por aí que se mostraram definidos há pouco o pio e o que não o é — porquanto o odioso aos deuses se revelou também caro a eles. De modo que disso te dispenso, Eutífron: se quiseres, que todos`,

  "9d": `os deuses o julguem injusto e todos o odeiem. Mas será esta a correção que agora fazemos no argumento — que é ímpio o que todos os deuses odeiam, e pio o que todos amam; e o que uns amam e outros odeiam, nem uma coisa nem outra, ou as duas? É assim que queres que fique agora definido para nós o pio e o ímpio?

Eutífron — E que o impede, Sócrates?

Sócrates — Da minha parte, nada, Eutífron. Mas examina tu o teu lado: se, partindo dessa suposição, me ensinarás com mais facilidade o que prometeste.`,

  "9e": `Eutífron — Pois eu diria que é pio isto: o que todos os deuses amam; e o contrário, o que todos os deuses odeiam, ímpio.

Sócrates — Examinemos, pois, também isto, Eutífron: se está bem dito. Ou havemos de deixar correr, aceitando de nós mesmos e dos outros que, se alguém apenas afirma que algo é assim, concedamos que assim seja? Ou é preciso examinar o que diz quem diz?

Eutífron — É preciso examinar. Contudo, eu por mim penso que agora está bem dito.`,

  "10a": `Sócrates — Depressa saberemos melhor, meu bom amigo. Considera o seguinte: o pio é amado pelos deuses por ser pio, ou é pio por ser amado?

Eutífron — Não sei o que queres dizer, Sócrates.

Sócrates — Pois tentarei falar mais claramente. Dizemos algo levado e algo que leva, algo conduzido e algo que conduz, algo visto e algo que vê — compreendes que todas essas coisas diferem entre si, e em que diferem?

Eutífron — Parece-me que compreendo.

Sócrates — E não há também algo amado, e, diferente disso, aquilo que ama?

Eutífron — Como não?`,

  "10b": `Sócrates — Dize-me, então: o que é levado é levado porque o levam, ou por outra razão?

Eutífron — Não, por essa mesma.

Sócrates — E o conduzido, porque o conduzem; e o visto, porque o veem?

Eutífron — Sem dúvida.

Sócrates — Logo, não é por ser coisa vista que se vê, mas ao contrário: por ser vista é que é coisa vista; nem é por ser coisa conduzida que se conduz, mas por ser conduzida é que é coisa conduzida; nem é por ser coisa levada que se leva, mas por ser levada é que é coisa levada. Está claro, Eutífron, o que`,

  "10c": `quero dizer? Quero dizer isto: que, se algo se gera ou padece algo, não é por ser coisa gerada que se gera, mas por gerar-se é que é coisa gerada; nem é por ser coisa paciente que padece, mas por padecer é que é coisa paciente. Ou não concordas assim?

Eutífron — Concordo.

Sócrates — E o amado não é também algo que se gera, ou que padece algo por parte de alguém?

Eutífron — Sem dúvida.

Sócrates — Logo, com ele se dá o mesmo que com os anteriores: não é por ser coisa amada que é amado por quem o ama, mas por ser amado é que é coisa amada?

Eutífron — Necessariamente.`,

  "10d": `Sócrates — Que dizemos, então, a respeito do pio, Eutífron? Não é ele amado por todos os deuses, segundo o teu argumento?

Eutífron — Sim.

Sócrates — E é por esta razão, por ser pio, ou por outra?

Eutífron — Não, por essa mesma.

Sócrates — Logo, é por ser pio que é amado, e não é por ser amado que é pio?

Eutífron — Assim parece.

Sócrates — Mas, por outro lado, é por ser amado pelos deuses que é coisa amada e cara aos deuses.

Eutífron — Como não?

Sócrates — Então o caro aos deuses não é o pio, Eutífron, nem o pio é o caro aos deuses, como dizes: são duas coisas diferentes.`,

  "10e": `Eutífron — Como assim, Sócrates?

Sócrates — Porque concordamos que o pio é amado por ser pio, e não que é pio por ser amado. Não é verdade?

Eutífron — Sim.

Sócrates — Ao passo que o caro aos deuses, por ser amado pelos deuses, é caro aos deuses por esse mesmo ser amado; e não é por ser caro aos deuses que é amado.

Eutífron — Dizes a verdade.

Sócrates — Mas se fossem a mesma coisa, caro Eutífron, o caro aos deuses e o pio, então: se o pio fosse amado por ser pio,`,

  "11a": `também o caro aos deuses seria amado por ser caro aos deuses; e se o caro aos deuses fosse caro aos deuses por ser amado pelos deuses, também o pio seria pio por ser amado. Ora, vês que se dão de modo contrário, por serem inteiramente diferentes um do outro. Pois o caro aos deuses, por ser amado, é tal que se ama; ao passo que o pio, por ser tal que se ama, é por isso amado. E arrisco dizer, Eutífron, que, perguntado sobre o que vem a ser o pio, não me quiseste revelar a sua essência, mas dizer dele antes um acidente: que o pio padece isto, ser amado por todos`,

  "11b": `os deuses. Mas o que ele é, ainda não disseste. Se te apraz, pois, não mo escondas: dize outra vez, desde o princípio, que coisa é o pio, quer seja amado pelos deuses, quer padeça o que for — porque a esse respeito não vamos divergir. Dize de bom grado: que é o pio e que é o ímpio?

Eutífron — Mas, Sócrates, não sei como dizer-te o que penso. Pois de algum modo anda sempre à roda o que propomos, e não quer ficar onde o assentamos.

Sócrates — Parecem ser, Eutífron, do nosso antepassado`,

  "11c": `Dédalo as coisas que dizes. Se fosse eu a dizê-las e a assentá-las, talvez zombasses de mim, alegando que também a mim, por parentesco com ele, as obras feitas de palavras fogem e não querem ficar onde as põem. Mas as suposições são tuas. É preciso, então, outra zombaria: elas não querem ficar contigo, como a ti mesmo parece.

Eutífron — A mim me parece, Sócrates, que o que se disse merece mais ou menos a mesma zombaria; pois esse andar à roda, esse não ficar no mesmo lugar, não sou eu quem lho põe.`,

  "11d": `És tu, ao que me parece, o Dédalo — que, por mim, isso teria ficado assim.

Sócrates — Arrisco então, companheiro, ter-me tornado mais hábil na arte do que aquele homem, tanto quanto ele fazia mover-se apenas as suas próprias obras, e eu, ao que parece, além das minhas, também as alheias. E o mais engenhoso da minha arte é justamente que sou sábio contra a vontade; pois eu preferiria que as minhas palavras ficassem firmes e imóveis a ter, além da`,

  "11e": `sabedoria de Dédalo, as riquezas de Tântalo. Mas basta disso. Já que me pareces indolente, eu mesmo te ajudarei de bom grado a mostrar-me como podes ensinar-me acerca do pio. E não desistas antes do tempo. Repara se não te parece forçoso que tudo o que é pio seja justo.

Eutífron — Parece-me.

Sócrates — E também tudo o que é justo é pio? Ou o pio`,

  "12a": `é todo justo, mas o justo não é todo pio — antes uma parte dele é pia, e outra, alguma outra coisa?

Eutífron — Não te acompanho, Sócrates, no que dizes.

Sócrates — E no entanto és mais moço do que eu não menos do que és mais sábio. Mas, como digo, andas indolente pela riqueza da tua sabedoria. Esforça-te, ó bem-aventurado: não é difícil compreender o que digo. Digo, pois, o contrário do que compôs o poeta que compôs:

"Zeus, que tudo isso fez e tudo plantou,`,

  "12b": `não se quer censurar; pois onde há temor, aí há também pudor."

Eu, portanto, divirjo desse poeta. Digo-te em quê?

Eutífron — Sem dúvida.

Sócrates — Não me parece que onde há temor haja também pudor. Pois muitos, ao que me parece, temendo doenças, pobreza e muitas outras coisas do gênero, temem sim, mas não têm pudor algum daquilo que temem. Não te parece também assim?

Eutífron — Sem dúvida.

Sócrates — Mas onde há pudor, aí há também temor. Pois haverá quem, tendo pudor e vergonha de alguma coisa, não tema`,

  "12c": `ao mesmo tempo, receando a reputação de perverso?

Eutífron — Teme, certamente.

Sócrates — Logo, não é correto dizer "onde há temor, aí há também pudor", mas sim: onde há pudor, aí há também temor — não, porém, que onde haja temor haja pudor em toda parte. Pois o temor, penso, é mais extenso que o pudor: o pudor é parte do temor, assim como o ímpar é parte do número. De modo que não é onde há número que há também ímpar, mas onde há ímpar há também número. Acompanhas-me agora?

Eutífron — Perfeitamente.

Sócrates — Pois era coisa desse gênero que eu perguntava há pouco: onde há`,

  "12d": `justo, há também pio? Ou onde há pio há também justo, mas onde há justo nem sempre há pio — sendo o pio parte do justo? Havemos de dizer assim, ou te parece de outro modo?

Eutífron — Não, assim mesmo. Pareces-me dizer o correto.

Sócrates — Observa então o que vem depois. Se o pio é parte do justo, é preciso, ao que parece, descobrirmos que parte do justo é o pio. Ora, se me perguntasses alguma daquelas coisas de agora há pouco — por exemplo, que parte do número é o par, e que número vem a ser esse —, eu diria: aquele que não é escaleno, mas isósceles. Ou não te parece?

Eutífron — Parece-me.`,

  "12e": `Sócrates — Tenta, pois, ensinar-me assim também tu que parte do justo é o pio, para que possamos dizer a Meleto que não nos faça mais injustiça nem nos denuncie por irreverência, uma vez que já aprendemos suficientemente contigo o que é devoto e pio e o que não é.

Eutífron — Pois isto me parece, Sócrates: que a parte do justo que é devota e pia é a que se refere ao cuidado dos deuses, e que a que se refere ao dos homens é a parte restante do justo.

Sócrates — E pareces-me falar bem, Eutífron. Mas`,

  "13a": `ainda me falta uma coisinha: é que não entendo ainda que cuidado é esse que nomeias. Pois certamente não dizes que o cuidado para com os deuses é tal qual os cuidados que se têm com as demais coisas. Dizemos, por exemplo, que nem todos sabem cuidar de cavalos, mas só o cavaleiro. Não é assim?

Eutífron — Sem dúvida.

Sócrates — Pois a arte de montar é o cuidado dos cavalos.

Eutífron — Sim.

Sócrates — Nem todos sabem cuidar de cães, mas só o caçador.

Eutífron — Assim é.

Sócrates — Pois a arte da caça é o cuidado dos cães.`,

  "13b": `Eutífron — Sim.

Sócrates — E a arte do boieiro, o cuidado dos bois.

Eutífron — Sem dúvida.

Sócrates — E a piedade e a devoção, o cuidado dos deuses, Eutífron? É isso que dizes?

Eutífron — É.

Sócrates — E não é certo que todo cuidado realiza a mesma coisa? Algo assim: visa a algum bem e proveito daquilo que é cuidado — como vês que os cavalos, cuidados pela arte de montar, são beneficiados e se tornam melhores. Ou não te parece?

Eutífron — Parece-me.

Sócrates — E os cães, pela arte da caça; e os`,

  "13c": `bois, pela do boieiro; e todo o resto do mesmo modo. Ou julgas que o cuidado se dá para dano do que é cuidado?

Eutífron — Por Zeus, não.

Sócrates — Mas para proveito?

Eutífron — Como não?

Sócrates — Então também a piedade, sendo cuidado dos deuses, é proveito dos deuses e os torna melhores? E concederias tu isto: que, cada vez que praticas algo pio, tornas melhor algum dos deuses?

Eutífron — Por Zeus, eu não.

Sócrates — Nem eu, Eutífron, creio que digas isso — longe disso. Foi justamente por isso que te perguntei`,

  "13d": `que cuidado dos deuses seria esse de que falavas: por não julgar que falasses de um tal cuidado.

Eutífron — E com razão, Sócrates, pois não é desse que falo.

Sócrates — Muito bem. Mas que cuidado dos deuses viria a ser a piedade?

Eutífron — Aquele, Sócrates, com que os escravos cuidam dos senhores.

Sócrates — Compreendo: seria uma espécie de serviço aos deuses, ao que parece.

Eutífron — Exatamente.

Sócrates — Poderias então dizer-me a que obra serve o serviço prestado aos médicos? Não é à saúde, julgas?

Eutífron — Julgo.`,

  "13e": `Sócrates — E o serviço prestado aos construtores de navios? A que obra serve?

Eutífron — É claro, Sócrates, que a um navio.

Sócrates — E o prestado aos construtores, a uma casa?

Eutífron — Sim.

Sócrates — Dize então, meu excelente amigo: o serviço prestado aos deuses serviria à realização de que obra? É claro que o sabes, uma vez que afirmas conhecer as coisas divinas melhor que homem algum.

Eutífron — E digo a verdade, Sócrates.

Sócrates — Dize, então, por Zeus: que vem a ser aquela obra belíssima que os deuses realizam servindo-se de nós como servidores?

Eutífron — Muitas e belas, Sócrates.`,

  "14a": `Sócrates — Também os generais, meu amigo; e no entanto dirias facilmente o essencial delas: que realizam a vitória na guerra. Não é?

Eutífron — Como não?

Sócrates — E muitas e belas coisas realizam também, creio, os lavradores; mas o essencial da sua obra é o alimento tirado da terra.

Eutífron — Sem dúvida.

Sócrates — E das muitas e belas coisas que os deuses realizam, qual é o essencial da obra?

Eutífron — Já te disse há pouco, Sócrates, que`,

  "14b": `é trabalho maior aprender com exatidão como tudo isso se dá. Digo-te, contudo, simplesmente isto: que, se alguém sabe dizer e fazer o que é agradável aos deuses, orando e sacrificando, essas coisas são as pias, e são elas que salvam as casas particulares e o que é comum às cidades. E o contrário do que lhes é agradável é irreverente, e é isso que subverte tudo e tudo arruína.

Sócrates — Bem mais brevemente, Eutífron, se quisesses, terias dito o essencial do que eu perguntava. Mas é que não`,

  "14c": `estás disposto a ensinar-me — está claro. Pois agora mesmo, quando estavas prestes a alcançá-lo, desviaste-te; se tivesses respondido, eu já teria aprendido de ti, suficientemente, o que é a piedade. Agora, porém — já que é forçoso que o amante siga o amado por onde este o conduza —, que dizes outra vez ser o pio e a piedade? Não é uma certa ciência de sacrificar e de orar?

Eutífron — É.

Sócrates — E sacrificar não é dar aos deuses, e orar, pedir aos deuses?

Eutífron — Exatamente, Sócrates.`,

  "14d": `Sócrates — A piedade seria, então, por esse argumento, uma ciência de pedir e de dar aos deuses.

Eutífron — Compreendeste muito bem, Sócrates, o que eu disse.

Sócrates — É que sou desejoso da tua sabedoria, meu amigo, e a ela dirijo o pensamento, de modo que nada do que disseres cairá por terra. Mas dize-me: que serviço é esse prestado aos deuses? Dizes que consiste em pedir-lhes e dar-lhes?

Eutífron — Digo.

Sócrates — E pedir corretamente não seria pedir-lhes aquilo de que precisamos deles?

Eutífron — E que outra coisa?`,

  "14e": `Sócrates — E dar corretamente, retribuir-lhes aquilo de que eles porventura precisam de nós? Pois não seria coisa de perito oferecer a alguém, como dádiva, aquilo de que ele não precisa.

Eutífron — Dizes a verdade, Sócrates.

Sócrates — A piedade seria então, Eutífron, uma espécie de arte mercantil entre deuses e homens, de uns para com os outros.

Eutífron — Mercantil, se assim te é mais agradável nomear.

Sócrates — Não me é nada mais agradável, se não for verdadeiro. Explica-me: que proveito vem aos deuses das dádivas que recebem de nós? Pois o que eles dão`,

  "15a": `é claro para qualquer um: não temos bem algum que eles não nos deem. E do que recebem de nós, que proveito tiram? Ou levamos tanta vantagem sobre eles nesse comércio, que deles recebemos todos os bens, e eles, de nós, nada?

Eutífron — Mas julgas tu, Sócrates, que os deuses tiram proveito daquilo que recebem de nós?

Sócrates — Então que viriam a ser, Eutífron, essas nossas dádivas aos deuses?

Eutífron — Que outra coisa julgas que sejam senão honra, privilégios e — o que eu dizia agora mesmo — gratidão?`,

  "15b": `Sócrates — Então o pio é o que lhes é grato, Eutífron, e não o que lhes é proveitoso nem caro aos deuses?

Eutífron — Eu penso que é, mais que tudo, o que lhes é caro.

Sócrates — Isto é, então, outra vez, ao que parece, o pio: o que é caro aos deuses.

Eutífron — Exatamente.

Sócrates — E hás de admirar-te, dizendo tais coisas, se as tuas palavras te parecerem não ficar quietas mas andar? E me acusarás a mim, o Dédalo, de fazê-las andar, sendo tu muito mais hábil que Dédalo, a ponto de fazê-las girar em círculo? Ou não percebes que o nosso argumento, tendo dado a volta, chegou de novo ao mesmo`,

  "15c": `ponto? Pois hás de lembrar-te de que, antes, o pio e o caro aos deuses não nos pareceram a mesma coisa, mas diferentes um do outro. Ou não te lembras?

Eutífron — Lembro-me.

Sócrates — E agora não notas que dizes ser pio o que é caro aos deuses? E isso vem a ser outra coisa senão o caro aos deuses? Ou não?

Eutífron — Sem dúvida.

Sócrates — Logo, ou concordávamos mal há pouco, ou, se então concordávamos bem, agora não assentamos corretamente.

Eutífron — Assim parece.

Sócrates — Temos, pois, de examinar outra vez desde o princípio que é o pio; porque, enquanto não aprender, não hei de acovardar-me de bom grado.`,

  "15d": `Não me desprezes: aplica de todo modo o pensamento e dize agora, o mais que puderes, a verdade. Pois tu a sabes, se algum homem a sabe, e não se deve soltar-te, como a Proteu, antes que a digas. Se não soubesses com clareza o pio e o ímpio, não haveria como jamais tivesses tentado, em favor de um jornaleiro, processar por homicídio um homem velho, teu pai; terias temido arriscar-te diante dos deuses, não fosse agir sem correção, e terias tido vergonha diante dos homens. Agora, porém, bem sei que`,

  "15e": `julgas saber com clareza o que é pio e o que não é. Dize, pois, excelente Eutífron, e não me escondas o que dele pensas.

Eutífron — Fica para outra vez, Sócrates. Agora tenho pressa, e é hora de ir-me.

Sócrates — Que fazes, companheiro! Vais-te embora, derrubando-me da grande esperança que eu tinha: a de que, aprendendo contigo o que é pio e o que não é, me livraria da denúncia de Meleto, mostrando-lhe`,

  "16a": `que me tornei sábio nas coisas divinas graças a Eutífron, que já não improviso por ignorância nem inovo a respeito delas, e que, além disso, hei de viver melhor o resto da vida.`,
};
