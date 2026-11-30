# Diário — Produto

> O que o app é e como ele funciona. Vale para o código e para o design.
> Quando o grupo decide algo, este arquivo muda (com aprovação, veja `CLAUDE.md`).
> O que estamos construindo agora fica em [`MVP.md`](MVP.md).

## O que é

Um aplicativo de **diário pessoal**, open source, para celular e computador. É um **app web instalável** (PWA): um site que pode ser colocado na tela inicial e funciona sem internet, com o mesmo código no celular e no computador.

- **Sem servidor, sem conta, sem login.** Tudo fica guardado **só no aparelho**.
- **Sem inteligência artificial.** O que o app monta (lista de tópicos, destaques) vem de regras simples.
- **Sem criptografia, por enquanto.** O app e o README dizem isso claramente.
- Licença MIT. Hospedagem: Vercel ou Netlify.

## A ideia central: tudo é texto

Cada dia é **um documento de texto livre**. Humor, hora, lembrete e assuntos para a terapia não são campos de formulário: são **comandos escritos no próprio texto**, terminados por uma barra (`humor/4`, `hora/14:32`).

- O texto é a **única fonte de verdade**. A interface nunca mostra um dado que não esteja no texto.
- Os botões da barra de comandos são **atalhos**: só escrevem ou trocam comandos no texto. A pessoa sempre pode digitá-los à mão.
- Quem quiser pode nunca usar comando nenhum e só escrever.
- Na leitura, os comandos aparecem "polidos" (chips, cores, etiquetas). Ao editar, o comando volta a aparecer como texto.
- **Pop-ups também são atalhos.** Quem não quer digitar comandos preenche só o conteúdo (texto, humor) num pop-up, e o app escreve o texto com os comandos no dia certo. Exemplo: a pessoa escreve "me senti mal na reunião" e toca no humor 1; o app escreve `hora/14:32 humor/1 terapia(T)/ me senti mal na reunião` no texto de hoje, com o `/terapia` na linha de baixo.

## Dados

- Um registro por dia: `{ data: "AAAA-MM-DD", texto: string }`.
- Nada além disso é guardado: humor, blocos, tópicos e lembretes são **lidos do texto** toda vez.
- O humor é um número de 1 a 5, nunca um emoji ou uma cor.
- Os dados não podem ser perdidos: nunca sobrescrever um dia sem ter certeza.
- Armazenamento no navegador (IndexedDB, pela biblioteca `idb`).

## Comandos

| Comando | Exemplo | O que faz | No MVP? |
|---|---|---|---|
| `hora/` | `hora/14:32` | Abre um novo momento do dia (bloco) com horário. O botão insere a hora atual | Sim |
| `humor/N` | `humor/4` | Registra como a pessoa se sente no momento, de 1 a 5 | Sim |
| `terapia/` | `terapia(T)/ falar sobre prazos` | Registra um assunto para levar à terapia; fecha com `/terapia` sozinho numa linha | Sim |
| `lembrete/` | `lembrete/ ligar pro dentista` | Um recado para o dia: fica no topo da página e marca o dia no calendário; fecha com `/lembrete` sozinho numa linha | Sim |
| `sentimento/` | `sentimento/an1` | Sentimento por sigla e intensidade de 1 a 3 | Não (lista de siglas em aberto) |
| `apelido/` | `apelido/ o dia do campeonato` | Dá um nome ao dia inteiro | Não |

Regras gerais:
- Um comando precisa **começar a linha** ou vir **logo depois de outro comando** (espaços não atrapalham). Assim, `hora/14:30 humor/5` vale como os dois comandos, e `hora/14:30 humor/5 almocei fora` também, com o texto depois. No meio de uma frase, como em "meu humor/4 hoje", é texto comum.
- Os comandos de uma mesma linha valem juntos: se um deles é `hora/`, todos entram no bloco que ele abre, em qualquer ordem. `humor/5 hora/14:30` é o mesmo que `hora/14:30 humor/5`.
- O editor só mexe no que a pessoa **digita**. Texto colado fica exatamente como veio.
- Maiúsculas e minúsculas valem igual: `Humor/4` é o mesmo que `humor/4`, porque o teclado do celular costuma começar a linha com maiúscula.
- **Dica de uso:** no modo escrever, quando o cursor está logo depois de um comando ainda vazio (ao digitar o comando ou ao tocar nele), o app mostra, na cor do "Escreva aqui...", como usar o comando. A dica não entra no texto e some assim que a pessoa escreve:
  - `hora/` *a hora, como 14:30*
  - `humor/` *seu humor de 1 a 5*
  - `terapia(T)/` *o assunto para a terapia*
  - `lembrete/` *o que lembrar*
- `humor/1` e `humor/ 1` valem os dois.
- Um comando escrito errado continua no texto como texto comum, com **fundo de aviso e ícone de alerta**. O aviso só aparece quando o cursor sai da linha (enquanto a pessoa escreve, nada pisca). Com o cursor no comando, um **balão** mostra o motivo e como corrigir:

  | Caso | Exemplo | Texto do balão |
  |---|---|---|
  | Humor fora de 1 a 5, ou sem número | `humor/7`, `humor/abc`, `humor/` | O humor vai de 1 a 5. Ex.: humor/4 |
  | Hora inválida, ou sem hora | `hora/25:00`, `hora/abc`, `hora/` | Use a hora assim: hora/14:30 |
  | Dois `hora/` na mesma linha (no segundo) | `hora/14:30 hora/15:00` | Só vale um hora/ por linha |
  | Humor num dia futuro | `humor/4` num dia futuro | Não dá para registrar humor num dia que ainda não chegou |
  | Letra de terapia que não é T nem F | `terapia(X)/` | Use terapia(T)/ para aberto ou terapia(F)/ para concluído |

### Hora e blocos

- O dia sempre começa com **um bloco sem hora**. Tudo vai para ele até aparecer um `hora/`.
- Só `hora/` abre um bloco com horário. `hora/14:32` seguido de `humor/4` é um bloco só.
- Cada bloco tem **no máximo um humor**.

### Humor

| Número | Nome |
|---|---|
| 1 | Muito mal |
| 2 | Mal |
| 3 | Médio |
| 4 | Bem |
| 5 | Muito bem |

- Na tela, o humor sempre aparece como **ponto colorido + número + nome** (ex.: "4 · Bem"). Nunca só a cor.
- O humor vale **onde for escrito**, com ou sem hora. Cada bloco tem no máximo um humor: um segundo `humor/` no mesmo bloco abre um momento novo, sem hora. Não é erro e não ganha aviso.
- **No dia de hoje**, o app junta a hora atual ao humor, porque a hora é conhecida e guarda o dado para as estatísticas no futuro. Quando a pessoa **digita** um `humor/` e o cursor sai da linha (com Enter, tocando em outro lugar ou saindo do app), o **editor** arruma o texto:
  - **Bloco com hora e sem humor:** o comando vai para a linha do `hora/` do bloco. Se a linha de onde ele saiu fica vazia, ela some.
  - **Bloco sem hora** (o começo do dia), ou **bloco que já tem humor:** o editor escreve `hora/` com a hora atual antes do humor, na mesma linha, abrindo um bloco novo: `hora/15:10 humor/3`.
- O **botão** de humor, no dia de hoje, segue a mesma regra:
  - **Bloco com hora e sem humor:** escreve `humor/N` na linha do `hora/`.
  - **Bloco sem hora**, ou **bloco que já tem humor:** abre um bloco novo, numa linha logo abaixo da linha do cursor, com a hora atual e o humor: `hora/15:10 humor/3`. Se a linha do cursor estiver vazia, usa ela mesma.
- **Em dias passados**, o app nunca mexe no humor digitado nem acrescenta hora. O botão de humor escreve só `humor/N` onde está o cursor. Se ali o comando não valeria (no meio de uma frase), ele começa uma linha nova.
- O botão nunca troca um humor que já existe. Para corrigir, a pessoa toca na etiqueta e muda o número no texto.

### Dias que não são hoje

- **Hora:** o botão de hora escreve a hora de agora, o que só faz sentido no dia de hoje. Por isso, em dias passados e futuros, o botão de hora não aparece na barra de comandos, e o app nunca completa um `hora/` vazio com a hora atual. O comando `hora/` digitado vale em qualquer dia: a pessoa pode escrever `hora/09:15` para contar algo que aconteceu, ou vai acontecer, nessa hora.
- **Humor em dias futuros:** `humor/` é sempre um erro, porque ninguém registra como se sente num dia que ainda não chegou. O comando ganha o mesmo aviso dos comandos escritos errado e não conta como humor. O botão de humor não aparece na barra de comandos.
- **Humor em dias passados:** vale com ou sem hora (veja "Humor"). O botão de humor aparece na barra de comandos e escreve só `humor/N`, sem hora.
- **Barra de comandos:** hoje, ela tem hora, humor, terapia e lembrete. Em dias passados, humor e terapia. Em dias futuros, só lembrete.

### Terapia

- Ao digitar `terapia/`, o app escreve `terapia(T)/`. T = tópico aberto, ainda não falado; F = concluído, já falado.
- O tópico é todo o texto depois do comando, até o fechamento; não há título à parte. Onde o espaço for curto, como na lista de tópicos, um texto grande termina com "...".
- Um Enter começa um parágrafo novo dentro do tópico. **Dois Enters seguidos** (uma linha em branco) fazem o app fechar o tópico: ele escreve `/terapia` no começo dessa linha.
- O `/terapia` fica sempre **sozinho, no começo de uma linha**. Sem ele, o tópico vai até a próxima linha em branco ou até o fim do texto.
- Um `terapia/` novo, com outro tópico ainda aberto, fecha o anterior e abre outro.
- O tópico pertence ao **momento** (bloco) da linha onde começa, com a hora e o humor dele.
- **Hora e humor dentro do tópico:** quando a pessoa **digita** um `hora/` ou um `humor/` no texto de um tópico (na linha do `terapia/` ou nas de baixo, até o fechamento), o **editor** leva o comando para antes do `terapia/`, na linha dele, assim que o cursor sai da linha. Assim, todas as etiquetas ficam na mesma fileira. Ex.: `terapia(T)/ falar da minha alimentação hora/14:30 humor/3` vira `hora/14:30 humor/3 terapia(T)/ falar da minha alimentação`.
  - Só comandos com valor válido são levados (`hora/14:30`, `humor/3`). Escritos errado, eles ficam onde estão.
  - Se a linha do `terapia/` já tem um `hora/` (ou um `humor/`), o novo fica onde está, como texto.
  - No dia de hoje, depois disso vale a regra do humor: um humor sem hora ganha a hora atual (`hora/15:10 humor/3 terapia(T)/ …`). Em dias futuros, o `humor/` não é levado (lá ele é erro).
  - Como nas outras regras do editor, texto colado não é mexido.
- `terapia/` sem a letra (num texto colado, por exemplo) vale como tópico aberto; como todo texto colado, o app não o troca.
- **Na tela**, ao ler e ao escrever (como a hora e o humor): o `terapia/` vira a etiqueta "Tópico de terapia", na fileira da hora e do humor do momento; a letra vira um círculo ao lado dela, vazio para T e com check para F; e o `/terapia` vira uma linha que separa o tópico do texto seguinte. O texto de um tópico aberto fica na cor normal; o de um tópico concluído, na cor de texto secundário. O estado nunca depende só de cor: o círculo mostra se o tópico já foi falado.
- **Tocar no círculo** marca o tópico como falado (T vira F) ou desmarca (F vira T), trocando a letra no texto. **Tocar na etiqueta** mostra o comando como texto, para editar, como nas etiquetas de hora e humor. O círculo tem área de toque de pelo menos 44 px, maior que o desenho.
- Os tópicos de todos os dias aparecem no **card Tópicos de terapia, dentro da Centralizadora** (não há uma página só para eles), em duas abas: **Abertos** e **Arquivos** (os concluídos). Nas duas, o tópico mais novo fica em cima, e a lista rola dentro do card.
- Cada item mostra o círculo, o texto do tópico em até duas linhas e a data do dia: "Texto do tópico | 29/11/26". Um texto maior termina com "..." antes do "| 29/11/26". Nos Arquivos, o círculo tem o check, e o texto e a data ficam riscados. Cada item tem pelo menos 44 px de altura.
- **Tocar no círculo** de um tópico aberto marca como concluído: o comando no texto vira `terapia(F)/`, o item sai da lista com uma animação curta e vai para Arquivos, e um aviso "Tópico arquivado", com **Desfazer**, aparece por alguns segundos. Nos Arquivos, tocar no círculo devolve o tópico para Abertos (`terapia(T)/`). A pessoa também pode trocar a letra à mão.
- **Tocar no texto** abre o dia do tópico, no momento em que ele começa.
- Sem tópicos, o card mostra: "Ainda nada por aqui. Registre um tópico escrevendo terapia/ no seu dia." Nos Arquivos: "Nenhum tópico arquivado ainda."
- A busca aparece no card, mas só funciona depois do MVP.
- **Pelo pop-up "Tópico de terapia"** (o texto do tópico e o humor, opcional), aberto pelo botão Novo Tópico do card Tópicos de terapia, ao salvar, o app acrescenta ao fim do texto de **hoje** um momento novo, com a **hora atual**, numa fileira só:

  ```
  hora/14:32 humor/1 terapia(T)/ Texto do tópico
  /terapia
  ```

  Sem humor escolhido, o `humor/` não entra. Com o texto vazio, o botão Salvar não salva. O pop-up abre esmaecendo (0,3 s), sobre a tela desfocada, e fecha pelo X, tocando fora dele ou ao salvar; fechar sem salvar não escreve nada. O tópico novo aparece em Abertos.

### Lembrete

- O lembrete é um texto marcado como lembrete. Vale em **qualquer dia**: fica **no topo da página** do dia e marca o dia no calendário e na faixa da semana.
- Funciona como o tópico de terapia: o lembrete é todo o texto depois de `lembrete/`, até o fechamento. Dois Enters seguidos fazem o app escrever `/lembrete` no começo da linha em branco. O `/lembrete` fica sempre sozinho, no começo de uma linha. Sem ele, o lembrete vai até a próxima linha em branco ou até o fim do texto. Um `lembrete/` ou `terapia/` novo fecha o lembrete aberto.
- **Hora do lembrete:** um `hora/` na linha do `lembrete/` (`hora/11:00 lembrete/ Médico`) é a hora do lembrete. Ele **não abre um momento novo** no dia. Um `hora/` digitado dentro do texto do lembrete vai para antes do `lembrete/`, como no tópico de terapia. Fora do lembrete, `hora/` volta a valer como sempre.
- `humor/` não faz parte do lembrete: dentro dele, fica como texto.
- **No topo:** quando a pessoa digita um lembrete fora do topo, o editor leva o lembrete inteiro (do `lembrete/` até o `/lembrete`) para o começo do texto, assim que o cursor sai dele. Com vários lembretes, eles ficam no topo na ordem em que foram escritos. Texto colado não é mexido.
- **Na tela**, ao ler e ao escrever: o `lembrete/` vira a etiqueta "lembrete" (componente "Tag - Lembrete"), na fileira com a hora do lembrete, e o `/lembrete` vira uma linha que separa o lembrete do resto do dia.
- **Pelo pop-up "Novo lembrete"** (título, data, hora opcional e nota), aberto pela Centralizadora ou pelo botão de lembrete da barra lateral, ao salvar, o app escreve no topo do dia escolhido, depois dos lembretes que já estão lá. O pop-up abre e fecha como o de terapia (esmaecendo em 0,3 s, sobre a tela desfocada):

  ```
  hora/12:00 lembrete/ Título
  Nota
  /lembrete
  ```

  Sem hora, o `hora/` não entra. A opção "Período" (lembrete em vários dias) fica para depois do MVP.
- **Dia futuro vazio:** abaixo do "Escreva aqui...", no mesmo estilo de texto: "Use lembrete/ para deixar um recado para este dia. Ele fica no topo da página e marca o dia no calendário."

## Telas e navegação

- **Mobile primeiro.** Quadro base: iPhone 16, **393 × 852**. O desktop é adaptação no fim.
- **Navegação: barra lateral** (decidido em 26/11/2026). Abre por cima da tela, pelo botão no canto superior esquerdo. Nela ficam a faixa da semana, a lista de dias e o botão **Central**.
  - **Faixa da semana:** um carrossel com os 7 dias, de segunda a domingo; arrastando, vai para outras semanas. Embaixo de cada dia, um pontinho para cada humor do dia, na cor do humor e na ordem do texto: até 3 pontinhos e, se houver mais, um **+** depois deles. A marca no canto mostra que o dia tem lembrete.
  - **Lista de dias:** todos os dias, de hoje até o primeiro dia escrito, do mais novo para o mais antigo, com Hoje no topo (no MVP, só os últimos 30 dias). Tocar no nome de um dia abre esse dia; a setinha ao lado mostra embaixo os horários dos momentos do dia, e tocar num horário abre o dia já nesse momento. Dia sem horário marcado não tem setinha.
  - Cada dia tem o próprio endereço: o gesto de voltar do navegador volta ao dia aberto antes.
- **Título do dia:** o dia da semana, junto de quão perto ele está de hoje:
  - hoje: só o dia da semana ("Quarta-feira");
  - ontem e amanhã: "Ontem, terça-feira", "Amanhã, quinta-feira";
  - até 6 dias: "Segunda-feira, há 4 dias", "Sábado, daqui a 3 dias";
  - de 7 dias até um mês, em semanas e dias: "Quarta-feira, daqui a uma semana", "Sábado, daqui a uma semana e 3 dias", "Terça-feira, há 2 semanas e um dia";
  - a partir de um mês, só em meses: "Segunda-feira, há um mês", "Sexta-feira, daqui a 3 meses";
  - a partir de um ano, só em anos: "Domingo, há um ano", "Quinta-feira, há 2 anos".
- **Centralizadora:** uma tela de cards, aberta pelo botão Central. Os cards são Tópicos de terapia, Calendário e Estatísticas. No MVP entram Tópicos de terapia e Calendário, com o botão de novo lembrete; Estatísticas fica para depois. Como no Figma: o card Calendário em cima, com o botão Novo Lembrete logo abaixo dele, e o card Tópicos de terapia embaixo.
- **Calendário:** o mês, de segunda a domingo. Cada dia mostra um pontinho por humor, na cor do humor e na ordem do texto, com a mesma regra da faixa da semana (até 3 pontinhos e um **+** se houver mais), sobre a célula neutra. A marca no canto mostra que o dia tem lembrete, e hoje fica destacado. Setas trocam o mês, e tocar num dia abre esse dia. Aparece como card na Centralizadora e em tela cheia, por "ver calendário".
- Ao abrir o app, o dia de hoje aparece direto, no modo ler, sem telas no meio (a exceção é a primeira abertura, com as Boas-vindas).
- **Boas-vindas:** só na primeira abertura, 5 telas com "Próximo", "Pular" e pontinhos de progresso, terminando em "Tudo pronto". Ali, "Começar" abre Hoje com o texto de exemplo, e "Quero saber mais" abre um guia com um assunto por função do app. O mesmo guia fica em Configurações › Como usar os comandos.
- **Configurações:** aberta pelo botão da barra lateral, com as abas em 3 grupos: Seus dados (Cópia de segurança, Excluir dados), Proteção e rotina (Bloqueio, Lembrete diário, Aparência) e Ajuda (Como usar os comandos, Instalar o app, Sobre e privacidade). Aba de função que ainda não existe abre uma tela "Em breve".
- Cada dia tem dois modos: **escrever** (Escritor) e **ler** (Leitor). Eles se alternam pelo botão no topo e também:
  - **tocar no texto** passa para o modo escrever, com o cursor onde a pessoa tocou (no celular, o teclado sobe);
  - no celular, **fechar o teclado** passa para o modo ler.
- Ao passar para o modo escrever **pelo botão do topo**, a tela não rola: o cursor vai para o fim da última coisa escrita, se ela estiver à vista acima de onde o teclado abre; se não estiver, vai para o fim da última linha à vista acima do teclado.
- A barra de comandos só aparece no modo escrever.
- A barra de comandos do Escritor fica **fixa**, logo acima do teclado. Os botões dela **só escrevem o comando onde está o cursor** (decidido em 26/11/2026). A exceção é o de humor, que abre a escolha de 1 a 5. Os pop-ups de terapia e de lembrete não abrem pela barra: abrem pela Centralizadora e pela barra lateral. Em dias passados e futuros, alguns botões somem (veja "Dias que não são hoje").
- O destaque de um comando (cor `comando/fundo-ativo`) aparece quando a pessoa toca, apaga ou escreve nele.

## Visual

O Figma é a referência visual: [arquivo DINT2-AV02](https://www.figma.com/design/rXmMMfGfCaPHqB6IY958T3/DINT2-AV02?node-id=1-3), página **Mobile Prototype**. Os links de cada tela e componente estão no `MVP.md`.

- **Cores:** vêm das variáveis do Figma (coleção Roles, modo Claro; humores em `humor/1` a `humor/5`). No código viram variáveis CSS (`--humor-1`… ), nunca cores soltas. O modo escuro existe no Figma, mas está oculto por enquanto. A paleta dos humores ainda pode mudar.
- **Fontes:** Lato (títulos), Cabin (interface) e Habibi (texto do diário, 16 px).
- **Medidas:** espaço entre blocos de 12 px; alvos de toque de pelo menos 44 px.
- **Acessibilidade:** contraste nível AA da WCAG; cor sempre acompanhada de número, texto ou ícone.

## Princípios

1. **O texto é a verdade.** Botões são atalhos; ao exportar, tudo sai como texto puro.
2. **Privacidade em primeiro lugar.** O app diz que os dados ficam no aparelho, sem criptografia, e nada vai para a internet.
3. **Comandos descobríveis, não obrigatórios.** Quem nunca leu as instruções consegue marcar o humor pelo botão.
4. **Escrever vem primeiro.** Abrir o app é abrir o dia de hoje.
5. **Calma, não gamificação.** Sem sequências nem metas que cobrem a pessoa. Tom acolhedor e discreto.

## Fora do escopo

Login, contas, sincronização, backend, criptografia, compartilhamento e qualquer recurso de modelo de negócio.
