# Diário — MVP

> O objetivo atual. O Claude Code trabalha **uma tarefa por vez**, na ordem abaixo, e marca `[x]` quando termina.
> As regras do app estão em [`PRODUTO.md`](PRODUTO.md). Nada fora desta lista entra no código sem o grupo decidir.

## Objetivo

Uma primeira versão do Diário **publicada num endereço da internet**, em que dá para:

- escrever o dia de hoje, dividido em momentos com **hora** e **humor**;
- anotar **assuntos para a terapia**, digitando ou pelo pop-up, e vê-los no card da Centralizadora;
- deixar **lembretes** em dias futuros, digitando ou pelo pop-up, e vê-los em destaque quando o dia chega;
- ler e editar outros dias pela **barra lateral**;
- ver o mês no **calendário**, com o humor de cada dia;
- fechar o app, abrir de novo e o texto continuar lá.

Sem prazo definido: o grupo avança no ritmo possível, fase por fase.

## Pronto quando

- [ ] Dá para escrever no celular, fechar o app, abrir depois e o texto continua lá.
- [ ] Hora, humor, terapia e lembrete funcionam como está no `PRODUTO.md`.
- [ ] Os testes do parser passam (`npm test`).
- [ ] O app está publicado, pode ser instalado na tela inicial e abre sem internet.

## Telas do Figma

Página **Mobile Prototype** do arquivo [DINT2-AV02](https://www.figma.com/design/rXmMMfGfCaPHqB6IY958T3/DINT2-AV02?node-id=1-3). Ao implementar, leia o quadro pelo link.

| Tela | Estado | Quadro |
|---|---|---|
| Hoje | Escrevendo | [V2 TELA \| Diário Escritor](https://www.figma.com/design/rXmMMfGfCaPHqB6IY958T3/DINT2-AV02?node-id=988-10939) |
| Hoje | Lendo | [V2 TELA \| Diário Leitor](https://www.figma.com/design/rXmMMfGfCaPHqB6IY958T3/DINT2-AV02?node-id=988-11229) |
| Outro dia (passado) | Escrevendo | [V2 TELA \| Diário Escritor passado](https://www.figma.com/design/rXmMMfGfCaPHqB6IY958T3/DINT2-AV02?node-id=988-16791) |
| Outro dia (passado) | Lendo | [V2 TELA \| Diário Leitor passado](https://www.figma.com/design/rXmMMfGfCaPHqB6IY958T3/DINT2-AV02?node-id=988-16817) |
| Outro dia (futuro) | Escrevendo | [V2 TELA \| Diário Escritor Futuro](https://www.figma.com/design/rXmMMfGfCaPHqB6IY958T3/DINT2-AV02?node-id=988-16509) |
| Outro dia (futuro) | Lendo | [V2 TELA \| Diário Leitor futuro](https://www.figma.com/design/rXmMMfGfCaPHqB6IY958T3/DINT2-AV02?node-id=988-15901) |
| Barra lateral | Aberta | [Componente Sidebar](https://www.figma.com/design/rXmMMfGfCaPHqB6IY958T3/DINT2-AV02?node-id=961-17734) |
| Centralizadora | Cards Tópicos de terapia e Calendário | [V2 TELA \| Centralizadora](https://www.figma.com/design/rXmMMfGfCaPHqB6IY958T3/DINT2-AV02?node-id=988-11390) |
| Pop-up | Tópico de terapia | [Pop-up Terapia](https://www.figma.com/design/rXmMMfGfCaPHqB6IY958T3/DINT2-AV02?node-id=893-10793) |
| Pop-up | Novo lembrete | [Pop-up lembrete](https://www.figma.com/design/rXmMMfGfCaPHqB6IY958T3/DINT2-AV02?node-id=893-10796) |
| Boas-vindas | 5 telas, página claude (CL) | [Onboarding / 1 Bem-vindo](https://www.figma.com/design/rXmMMfGfCaPHqB6IY958T3/DINT2-AV02?node-id=1053-334) |
| Guia | Quero saber mais, página claude (CL) | [Guia / Quero saber mais](https://www.figma.com/design/rXmMMfGfCaPHqB6IY958T3/DINT2-AV02?node-id=1056-421) |
| Configurações | Lista, página claude (CL) | [Configurações](https://www.figma.com/design/rXmMMfGfCaPHqB6IY958T3/DINT2-AV02?node-id=1036-933) |
| Configurações | Em breve, página claude (CL) | [Configurações / Bloqueio (em breve)](https://www.figma.com/design/rXmMMfGfCaPHqB6IY958T3/DINT2-AV02?node-id=1039-344) |

**Componentes:** ficam na seção [Componentes em uso](https://www.figma.com/design/rXmMMfGfCaPHqB6IY958T3/DINT2-AV02?node-id=976-6160) da mesma página. Os principais: Título Dia, Bloco, Hora, Humor, Tag - Tópico de Terapia, command bar, humor_pop-up, toggle ler,escrever V3, Sidebar, Lista de dias (Sidebar), carrosel calendário, Terapia, Pop-up - New (Terapia/Evento), Time Set e Tábua de Humor - Popup Terapia.

## Tarefas

### Fase 0 — Base
- [x] 0.1 Trocar a tela de exemplo por uma página "Diário" simples.
- [x] 0.2 Trazer do Figma as cores (Roles, modo Claro, e `humor/1` a `humor/5`), as fontes e as sombras para variáveis CSS.
- [x] 0.3 Publicar na Vercel ou na Netlify e anotar o endereço no README.

### Fase 1 — Texto e parser
> A branch `prova-de-conceito` já tem um parser, os comandos do editor e o armazenamento, com testes. Reaproveitar o que estiver de acordo com o `PRODUTO.md` (lá os dados ficam no localStorage; aqui, no IndexedDB).
- [x] 1.1 Parser de `hora/` e `humor/`, com um teste para cada regra de blocos e humor do `PRODUTO.md`.
- [x] 1.2 Guardar e ler o texto de cada dia no aparelho.

### Fase 2 — Hoje (escrevendo)
- [x] 2.1 Tela Hoje com o título do dia e o editor de texto.
- [x] 2.2 Blocos com as etiquetas de hora e humor.
- [x] 2.3 Barra de comandos fixa acima do teclado, com os botões de hora e humor (sentimento e apelido ficam escondidos).
- [x] 2.4 Pop-up de humor de 1 a 5; o botão escreve o humor como manda o `PRODUTO.md` (na linha do `hora/` ou num bloco novo com a hora atual).
- [x] 2.5 Regras do editor para o humor digitado: vai para a linha do `hora/` do bloco; no bloco sem hora, ou num bloco que já tem humor, ganha um `hora/` com a hora atual; aviso de comando inválido.
- [x] 2.6 Texto de exemplo no dia vazio.
- [x] 2.7 Dica de uso nos comandos ainda vazios, na cor do "Escreva aqui...": `hora/` e `humor/` agora; `terapia/` e `lembrete/` ganham a dica nas tarefas 5.2 e 6.1.

### Fase 3 — Hoje (lendo)
- [x] 3.1 Botão de ler/escrever e modo leitura, com os comandos "polidos". No celular, fechar o teclado leva à leitura e tocar no texto volta à escrita.

### Fase 4 — Barra lateral e outros dias
- [x] 4.1 Barra lateral abre e fecha pelo botão, com tudo o que está no Figma. O que o MVP ainda não prevê (Central até a 5.4, novo lembrete até a 6.7, busca, Ver calendário e Configurações) aparece, mas não faz nada: o MVP mostra o design o máximo possível.
- [x] 4.2 Lista dos últimos 30 dias, do mais novo para o mais antigo (a regra geral, até o primeiro dia escrito, fica para depois do MVP); tocar no nome de um dia abre esse dia, a setinha mostra os horários dele e tocar num horário abre o dia nesse momento.
- [x] 4.3 Faixa da semana em carrossel (arrastando, vai para outras semanas), com os pontinhos de humor; abrir dias passados e futuros por ela.
- [x] 4.4 Título do dia com "Ontem", "Daqui a 3 dias" e assim por diante.
- [x] 4.5 Humor sem hora fora do dia de hoje: em dias passados, a barra de comandos aparece com o botão de humor, que escreve só `humor/N`; o app não mexe no humor digitado; um segundo humor no mesmo bloco abre um momento novo, sem aviso (regra nova do `PRODUTO.md`).

### Fase 5 — Terapia
- [x] 5.1 Parser de `terapia/`, com testes.
- [x] 5.2 No editor: `terapia/` digitado vira `terapia(T)/`, fechamento com dois Enters, dica de uso do `terapia/` e botão de terapia na barra (depois da hora e do humor), que só escreve `terapia/` onde está o cursor.
- [x] 5.3 Na tela, ao ler e ao escrever: etiqueta "Tópico de terapia" com o círculo (vazio para T, com check para F), a linha no lugar do `/terapia` e o texto do tópico concluído na cor secundária. Tocar no círculo marca e desmarca o tópico.
- [x] 5.4 Centralizadora com o card Tópicos de terapia, aberta pelo botão Central da barra lateral: abas Abertos e Arquivos, o mais novo em cima; marcar como concluído (vira `terapia(F)/`, com animação curta e Desfazer) e devolver dos Arquivos; tocar no texto abre o dia do tópico; card vazio com a dica do `terapia/`. A busca e o botão Novo Tópico aparecem, mas ainda não fazem nada (o pop-up é a 5.5). O calendário, a ordem dos cards e o botão Novo Lembrete ficam para a 6.5.
- [x] 5.5 Pop-up "Tópico de terapia", aberto pelo card da Centralizadora: ao salvar, escreve o momento no texto de hoje, no formato do `PRODUTO.md`.

### Fase 6 — Calendário e lembretes
- [ ] 6.1 Parser de `lembrete/`, com testes: o fechamento `/lembrete`, a hora do lembrete e o humor como texto dentro dele. No editor: dois Enters fecham o lembrete, o `hora/` digitado dentro vai para antes do `lembrete/` e o lembrete vai para o topo do texto. Botão de lembrete na barra (hoje e em dias futuros; nos futuros, só ele), que só escreve `lembrete/` onde está o cursor, e dica de uso do `lembrete/` vazio.
- [ ] 6.2 Dia futuro vazio: abaixo do "Escreva aqui...", o texto sobre os lembretes, no mesmo estilo.
- [ ] 6.3 Na tela, ao ler e ao escrever: etiqueta "lembrete" com a hora do lembrete na fileira e a linha no lugar do `/lembrete`.
- [ ] 6.4 Marca de lembrete na faixa da semana.
- [ ] 6.5 Card Calendário na Centralizadora: o mês com os pontinhos de humor de cada dia (mesma regra da faixa da semana), a marca de lembrete e o dia de hoje destacado; setas para trocar de mês; tocar num dia abre esse dia.
- [ ] 6.6 *(adiada: o grupo pensa depois)* Calendário em tela cheia, aberto por "ver calendário" no card e por "Ver calendário" na barra lateral.
- [ ] 6.7 Pop-up "Novo lembrete", aberto pela Centralizadora e pelo botão de lembrete da barra lateral: ao salvar, escreve o lembrete no dia escolhido, no formato do `PRODUTO.md`.

### Fase 7 — Boas-vindas
- [ ] 7.1 Boas-vindas na primeira abertura, com 5 telas (Bem-vindo, Tudo é texto, Seu dia em momentos, Seus dados ficam com você, Tudo pronto), "Próximo", "Pular" e pontinhos de progresso. "Pular" leva para Tudo pronto; "Começar" abre Hoje com o texto de exemplo.
- [ ] 7.2 Guia "Quero saber mais", aberto pela tela Tudo pronto: índice e os assuntos do que já existe no app (comandos, tópicos de terapia, lembretes, navegar pelos dias e instalar o app). O assunto Estatísticas fica escondido até existir.

### Fase 8 — Configurações
- [ ] 8.1 Tela Configurações, aberta pelo botão da barra lateral, com as 8 abas do Figma em 3 grupos.
- [ ] 8.2 Sobre e privacidade: repositório, licença, sem criptografia, dados só no aparelho e o aviso de que limpar os dados do navegador apaga o diário.
- [ ] 8.3 Instalar o app: passo a passo para computador, Android e iPhone.
- [ ] 8.4 Como usar os comandos: abre o guia da tarefa 7.2.
- [ ] 8.5 Cópia de segurança, Excluir dados, Bloqueio, Lembrete diário e Aparência abrem uma tela "Em breve".

### Fase 9 — Fechamento
- [ ] 9.1 App instalável e funcionando sem internet.
- [ ] 9.2 README atualizado e versão final publicada.

## Falta desenhar no Figma

Cada item precisa estar no Figma antes da tarefa que depende dele.

- [x] Aviso de comando inválido (tarefa 2.5): sugestão provisória na página claude (CL) do Figma
- [x] Dia vazio com texto de exemplo (2.6)
- [x] Tópico de terapia sendo escrito e já fechado (5.2 e 5.3): frame "Exemplo terapia" na página claude (CL)
- [x] Centralizadora do MVP: a tela "V2 TELA | Centralizadora", sem Estatísticas (5.4 e 6.5)
- [x] Pop-up de terapia sem título: variante "Terapia 2" do componente Pop-up - New (Terapia/Evento) (5.5)
- [ ] Animações dos pop-ups, como pede a nota "ajustar pop-ups" no Figma (6.7; a 5.5 usa a do protótipo: esmaecer em 0,3 s)
- [x] Dia futuro vazio com o texto sobre os lembretes, no mesmo estilo do "Escreva aqui..." (6.2)
- [x] Lembrete na tela: quadro "Exemplo lembretes" na página claude (CL) e componente "Tag - Lembrete" (6.3)
- [ ] Calendário em tela cheia (6.6, adiado)
- [x] Boas-vindas e guia "Quero saber mais": página claude (CL) (7.1 e 7.2)
- [x] Configurações e tela "Em breve": página claude (CL) (8.1 e 8.5)
- [ ] Telas Sobre e privacidade e Instalar o app (8.2 e 8.3)

## Em aberto

- **Formato do texto escrito pelo pop-up de lembrete:** há uma proposta no `PRODUTO.md`, a confirmar com o grupo antes da tarefa 6.7. (O do pop-up de terapia já foi decidido.)
- **Paleta dos humores:** a atual vale para o MVP, mas pode mudar.
- **Visual do aviso de comando inválido (a rever):** sugestão provisória na página claude (CL) do Figma: o comando continua como texto, com fundo `aviso/fundo` e ícone de alerta, e um balão com o motivo e como corrigir aparece quando o cursor está no comando. O mesmo visual vale para o humor em dias futuros. O balão aparece acima do comando e cobre a linha de cima enquanto o cursor está nele; ver no celular se incomoda.
- **Indicador de dia escrito na lista de dias:** a lista mostra todos os dias. Dá para colocar um indicador sutil de quais dias têm algo escrito e quais não têm (ainda não desenhado).

## Fora do MVP

Sentimentos, apelido do dia, estatísticas e Marcos, busca, as funções das abas de Configurações que ficam "Em breve" (cópia de segurança, excluir dados, bloqueio, lembrete diário e tema escuro), notificações e versão desktop.

**Observação sobre exportar e importar:** não é foco agora, mas sem isso, limpar os dados do navegador apaga o diário. A tela Sobre deve avisar isso, e o assunto volta depois do MVP.
