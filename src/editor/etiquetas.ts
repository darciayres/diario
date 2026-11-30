// Etiquetas de hora, humor e terapia dentro do editor (componentes "Hora", "Humor" e
// "Tag - Tópico de Terapia" do Figma). O texto nunca muda: as etiquetas só são desenhadas por cima
// dos comandos. Quando o cursor toca um comando, ele volta a aparecer como texto, com destaque.
// Na terapia (regras do PRODUTO.md): o terapia/ vira a etiqueta, a letra vira o círculo ao lado
// (vazio para T, com check para F), o /terapia vira uma linha e o texto de um tópico concluído
// fica na cor de texto secundário. Tocar no círculo marca e desmarca o tópico.
// No lembrete (componente "Tag - Lembrete"): o lembrete/ vira a etiqueta "lembrete", na fileira com
// a hora do lembrete, e o /lembrete vira uma linha, como o /terapia.

import { StateField, type EditorState, type Extension } from '@codemirror/state'
import { Decoration, EditorView, WidgetType, type DecorationSet } from '@codemirror/view'
import iconeTerapiaAberta from '../assets/icones/terapia_aberto.svg'
import iconeTerapiaConcluida from '../assets/icones/terapia_concluido.svg'
import iconeTerapia from '../assets/icones/supervised_user_circle.svg'
import iconeLembrete from '../assets/icones/bookmark.svg'
import { NOMES_DO_HUMOR } from '../humor.ts'
import { parse } from '../parser/index.ts'
import { diaFuturo as ehDiaFuturo, modoLeitura } from './modo.ts'

/** Um pedaço do texto que vira etiqueta, ou que aparece como texto destacado (cursor em cima). */
export type Trecho =
  | {
      tipo: 'etiqueta'
      de: number
      ate: number
      hora: string | null
      humor: number | null
      /** Tópico de terapia na fileira: true se aberto (T), false se concluído (F); null se não há. */
      terapia: boolean | null
      /** true se a fileira tem a etiqueta de lembrete. */
      lembrete: boolean
      linhaInteira: boolean
      /** Onde termina cada comando: é ali que o cursor vai ao tocar na etiqueta. */
      fimHora: number | null
      fimHumor: number | null
      fimTerapia: number | null
      /** Onde começa o terapia/ (para trocar a letra ao tocar no círculo). */
      inicioTerapia: number | null
      fimLembrete: number | null
    }
  | { tipo: 'ativo'; de: number; ate: number }
  /** O `/terapia` que fecha um tópico: vira uma linha. */
  | { tipo: 'fim-terapia'; de: number; ate: number }
  /** O `/lembrete` que fecha um lembrete: vira uma linha, como o `/terapia`. */
  | { tipo: 'fim-lembrete'; de: number; ate: number }
  /** O texto de um tópico concluído (F), da linha `linhaDe` até a `linhaAte`: fica na cor secundária. */
  | { tipo: 'concluido'; linhaDe: number; linhaAte: number; de: number; ate: number }

type Selecao = { from: number; to: number }

/** Um comando válido, com a posição no texto inteiro. */
type Comando = {
  de: number
  ate: number
  linha: number
  tipo: 'hora' | 'humor' | 'terapia' | 'lembrete'
  valor: string | number | boolean
}

/** Função pura: diz quais trechos do texto viram etiqueta e quais ficam destacados. */
export function calcularTrechos(texto: string, selecoes: readonly Selecao[], diaFuturo = false): Trecho[] {
  const linhas = texto.split('\n')
  const inicioDaLinha: number[] = []
  let pos = 0
  for (const linha of linhas) {
    inicioDaLinha.push(pos)
    pos += linha.length + 1
  }

  /** true se, na linha, fora do trecho [de, ate) só há espaços (posições no texto inteiro). */
  function soIssoNaLinha(linha: number, de: number, ate: number): boolean {
    const texto = linhas[linha]
    const ini = inicioDaLinha[linha]
    return texto.slice(0, de - ini).trim() === '' && texto.slice(ate - ini).trim() === ''
  }

  // Só os comandos válidos viram etiqueta; o parser já decidiu quais são e onde estão.
  const dia = parse(texto, { diaFuturo })
  const grupos: Comando[][] = []
  for (const bloco of dia.blocos) {
    const hora: Comando | null =
      bloco.hora !== null && bloco.colunasHora
        ? {
            tipo: 'hora',
            valor: bloco.hora,
            linha: bloco.linhaInicial,
            de: inicioDaLinha[bloco.linhaInicial] + bloco.colunasHora.de,
            ate: inicioDaLinha[bloco.linhaInicial] + bloco.colunasHora.ate,
          }
        : null
    const humor: Comando | null =
      bloco.humor !== null && bloco.linhaHumor !== null && bloco.colunasHumor
        ? {
            tipo: 'humor',
            valor: bloco.humor,
            linha: bloco.linhaHumor,
            de: inicioDaLinha[bloco.linhaHumor] + bloco.colunasHumor.de,
            ate: inicioDaLinha[bloco.linhaHumor] + bloco.colunasHumor.ate,
          }
        : null

    if (hora && humor) {
      const [primeiro, segundo] = hora.de < humor.de ? [hora, humor] : [humor, hora]
      // Na mesma linha, lado a lado (só espaço entre eles): uma fileira só.
      const ladoALado = hora.linha === humor.linha && texto.slice(primeiro.ate, segundo.de).trim() === ''
      // hora/ numa linha e humor/ logo na de baixo, os dois sozinhos: também uma fileira só, como no Figma.
      const empilhados =
        humor.linha === hora.linha + 1 &&
        soIssoNaLinha(hora.linha, hora.de, hora.ate) &&
        soIssoNaLinha(humor.linha, humor.de, humor.ate)
      if (ladoALado || empilhados) {
        grupos.push([primeiro, segundo])
        continue
      }
    }
    if (hora) grupos.push([hora])
    if (humor) grupos.push([humor])
  }

  // O terapia/ entra na fileira da hora e do humor quando vem junto deles, na mesma linha
  // (antes, no meio ou depois): uma fileira só, sempre na ordem hora, humor e terapia.
  const juntos = (a: Comando, b: Comando) =>
    a.linha === b.linha && a.ate <= b.de && texto.slice(a.ate, b.de).trim() === ''
  for (const topico of dia.topicos) {
    const inicio = inicioDaLinha[topico.linhaInicial]
    const terapia: Comando = {
      tipo: 'terapia',
      valor: topico.aberto,
      linha: topico.linhaInicial,
      de: inicio + topico.colunas.de,
      ate: inicio + topico.colunas.ate,
    }
    const antes = grupos.find((g) => juntos(g[g.length - 1], terapia))
    // Uma fileira mostra no máximo uma hora e um humor (dois humores são dois momentos).
    const repete = (g: Comando[]) => g.some((c) => antes?.some((d) => d.tipo === c.tipo))
    const depois = grupos.find((g) => g !== antes && juntos(terapia, g[0]) && !repete(g))
    // Ex.: em `hora/10:00 terapia(T)/ humor/2`, a hora e o humor estavam em fileiras separadas.
    const grupo = [...(antes ?? []), terapia, ...(depois ?? [])]
    const resto = grupos.filter((g) => g !== antes && g !== depois)
    grupos.length = 0
    grupos.push(...resto, grupo)
  }

  // O lembrete/ e a hora dele (o hora/ da mesma linha, que não abre momento): uma fileira só.
  for (const lembrete of dia.lembretes) {
    const inicio = inicioDaLinha[lembrete.linhaInicial]
    const grupo: Comando[] = [
      {
        tipo: 'lembrete',
        valor: true,
        linha: lembrete.linhaInicial,
        de: inicio + lembrete.colunas.de,
        ate: inicio + lembrete.colunas.ate,
      },
    ]
    if (lembrete.hora !== null && lembrete.colunasHora) {
      grupo.push({
        tipo: 'hora',
        valor: lembrete.hora,
        linha: lembrete.linhaInicial,
        de: inicio + lembrete.colunasHora.de,
        ate: inicio + lembrete.colunasHora.ate,
      })
    }
    grupos.push(grupo.sort((a, b) => a.de - b.de))
  }

  const trechos: Trecho[] = []
  for (const lembrete of dia.lembretes) {
    // O /lembrete que fecha o lembrete vira uma linha (ou volta a ser texto com o cursor em cima).
    if (!lembrete.fechado) continue
    const de = inicioDaLinha[lembrete.linhaFinal]
    const ate = de + linhas[lembrete.linhaFinal].length
    const tocado = selecoes.some((s) => s.from <= ate && s.to >= de)
    trechos.push({ tipo: tocado ? 'ativo' : 'fim-lembrete', de, ate })
  }
  for (const topico of dia.topicos) {
    // O /terapia que fecha o tópico vira uma linha (ou volta a ser texto com o cursor em cima).
    if (topico.fechado) {
      const de = inicioDaLinha[topico.linhaFinal]
      const ate = de + linhas[topico.linhaFinal].length
      const tocado = selecoes.some((s) => s.from <= ate && s.to >= de)
      trechos.push({ tipo: tocado ? 'ativo' : 'fim-terapia', de, ate })
    }
    // Tópico concluído: o texto fica na cor secundária (sem contar a linha do /terapia).
    if (!topico.aberto) {
      const linhaAte = topico.fechado ? topico.linhaFinal - 1 : topico.linhaFinal
      if (linhaAte >= topico.linhaInicial) {
        const de = inicioDaLinha[topico.linhaInicial]
        trechos.push({ tipo: 'concluido', linhaDe: topico.linhaInicial, linhaAte, de, ate: de })
      }
    }
  }
  for (const grupo of grupos) {
    const de = grupo[0].de
    const ate = grupo[grupo.length - 1].ate
    const tocado = selecoes.some((s) => s.from <= ate && s.to >= de)
    if (tocado) {
      for (const c of grupo) trechos.push({ tipo: 'ativo', de: c.de, ate: c.ate })
    } else {
      const hora = grupo.find((c) => c.tipo === 'hora')
      const humor = grupo.find((c) => c.tipo === 'humor')
      const terapia = grupo.find((c) => c.tipo === 'terapia')
      const lembrete = grupo.find((c) => c.tipo === 'lembrete')
      trechos.push({
        tipo: 'etiqueta',
        de,
        ate,
        hora: hora ? (hora.valor as string) : null,
        humor: humor ? (humor.valor as number) : null,
        terapia: terapia ? (terapia.valor as boolean) : null,
        lembrete: lembrete !== undefined,
        // Empilhados em duas linhas já são, por definição, sozinhos nas linhas deles.
        linhaInteira: grupo[0].linha !== grupo[grupo.length - 1].linha || soIssoNaLinha(grupo[0].linha, de, ate),
        fimHora: hora ? hora.ate : null,
        fimHumor: humor ? humor.ate : null,
        fimTerapia: terapia ? terapia.ate : null,
        inicioTerapia: terapia ? terapia.de : null,
        fimLembrete: lembrete ? lembrete.ate : null,
      })
    }
  }
  return trechos.sort((a, b) => a.de - b.de)
}

class EtiquetasWidget extends WidgetType {
  readonly hora: string | null
  readonly humor: number | null
  readonly terapia: boolean | null
  readonly lembrete: boolean
  readonly textoAbaixo: boolean

  constructor(
    hora: string | null,
    humor: number | null,
    terapia: boolean | null,
    lembrete: boolean,
    textoAbaixo = false,
  ) {
    super()
    this.hora = hora
    this.humor = humor
    this.terapia = terapia
    this.lembrete = lembrete
    this.textoAbaixo = textoAbaixo
  }

  eq(outro: EtiquetasWidget) {
    return (
      outro.hora === this.hora &&
      outro.humor === this.humor &&
      outro.terapia === this.terapia &&
      outro.lembrete === this.lembrete &&
      outro.textoAbaixo === this.textoAbaixo
    )
  }

  toDOM() {
    // Com texto depois do terapia/ na mesma linha, a fileira vira uma faixa própria acima da linha
    // (um bloco), e o texto fica sozinho na linha dele: assim o cursor tem só a altura do texto.
    const fileira = document.createElement(this.textoAbaixo ? 'div' : 'span')
    fileira.className = this.textoAbaixo ? 'etiquetas etiquetas--texto-abaixo' : 'etiquetas'
    if (this.hora !== null) {
      const hora = document.createElement('span')
      hora.className = 'etiqueta etiqueta--hora'
      hora.textContent = this.hora
      fileira.append(hora)
    }
    if (this.humor !== null) {
      const humor = document.createElement('span')
      humor.className = 'etiqueta etiqueta--humor'
      const ponto = document.createElement('span')
      ponto.className = 'etiqueta__ponto'
      ponto.style.background = `var(--humor-${this.humor})`
      ponto.setAttribute('aria-hidden', 'true')
      const numero = document.createElement('span')
      numero.textContent = String(this.humor)
      const separador = document.createElement('span')
      separador.className = 'etiqueta__separador'
      separador.setAttribute('aria-hidden', 'true')
      const nome = document.createElement('span')
      nome.textContent = NOMES_DO_HUMOR[this.humor]
      humor.append(ponto, numero, separador, nome)
      fileira.append(humor)
    }
    if (this.terapia !== null) {
      // Figma: "Tag - Tópico de Terapia" (T ou F): a etiqueta e, ao lado, o círculo.
      const grupo = document.createElement('span')
      grupo.className = 'etiqueta-terapia'
      const etiqueta = document.createElement('span')
      etiqueta.className = 'etiqueta etiqueta--terapia'
      const icone = document.createElement('img')
      icone.src = iconeTerapia
      icone.alt = ''
      icone.width = 24
      icone.height = 24
      const nome = document.createElement('span')
      nome.textContent = 'Tópico de terapia'
      etiqueta.append(icone, nome)
      const circulo = document.createElement('span')
      circulo.className = 'etiqueta-terapia__circulo'
      circulo.setAttribute('role', 'checkbox')
      circulo.setAttribute('aria-checked', String(!this.terapia))
      circulo.setAttribute('aria-label', 'Falado na terapia')
      const imagem = document.createElement('img')
      imagem.src = this.terapia ? iconeTerapiaAberta : iconeTerapiaConcluida
      imagem.alt = ''
      imagem.width = 20
      imagem.height = 20
      circulo.append(imagem)
      grupo.append(etiqueta, circulo)
      fileira.append(grupo)
    }
    if (this.lembrete) {
      // Figma: "Tag - Lembrete" (ícone bookmark e o nome).
      const etiqueta = document.createElement('span')
      etiqueta.className = 'etiqueta etiqueta--lembrete'
      const icone = document.createElement('img')
      icone.src = iconeLembrete
      icone.alt = ''
      icone.width = 20
      icone.height = 20
      const nome = document.createElement('span')
      nome.textContent = 'lembrete'
      etiqueta.append(icone, nome)
      fileira.append(etiqueta)
    }
    return fileira
  }

  // Deixa o toque chegar ao editor: tocar na etiqueta põe o cursor ali e mostra o comando.
  ignoreEvent() {
    return false
  }
}

/** A linha que fica no lugar do `/terapia` ou do `/lembrete` (Figma: "Divider"). */
class FimDaTerapiaWidget extends WidgetType {
  readonly rotulo: string
  constructor(rotulo = 'Fim do tópico de terapia') {
    super()
    this.rotulo = rotulo
  }
  eq(outro: FimDaTerapiaWidget) {
    return outro.rotulo === this.rotulo
  }
  toDOM() {
    const linha = document.createElement('span')
    linha.className = 'fim-terapia'
    linha.setAttribute('role', 'separator')
    linha.setAttribute('aria-label', this.rotulo)
    return linha
  }
  ignoreEvent() {
    return false
  }
}

const destaque = Decoration.mark({ class: 'comando-ativo' })
const linhaDeEtiquetas = Decoration.line({ class: 'linha-etiquetas' })
const linhaDoFimDaTerapia = Decoration.line({ class: 'linha-fim-terapia' })
const linhaConcluida = Decoration.line({ class: 'linha-terapia-concluida' })

function decorar(state: EditorState): DecorationSet {
  // No modo ler, todos os comandos aparecem como etiqueta, esteja o cursor onde estiver.
  const selecoes = state.facet(modoLeitura) ? [] : state.selection.ranges
  const trechos = calcularTrechos(state.doc.toString(), selecoes, state.facet(ehDiaFuturo))
  const decoracoes = []
  for (const t of trechos) {
    if (t.tipo === 'ativo') {
      if (t.ate > t.de) decoracoes.push(destaque.range(t.de, t.ate))
    } else if (t.tipo === 'fim-terapia' || t.tipo === 'fim-lembrete') {
      const rotulo = t.tipo === 'fim-lembrete' ? 'Fim do lembrete' : 'Fim do tópico de terapia'
      decoracoes.push(linhaDoFimDaTerapia.range(t.de))
      decoracoes.push(Decoration.replace({ widget: new FimDaTerapiaWidget(rotulo) }).range(t.de, t.ate))
    } else if (t.tipo === 'concluido') {
      for (let n = t.linhaDe; n <= t.linhaAte; n++) decoracoes.push(linhaConcluida.range(state.doc.line(n + 1).from))
    } else {
      const linha = state.doc.lineAt(t.de)
      if (!t.linhaInteira && (t.terapia !== null || t.lembrete)) {
        // Tópico com texto na mesma linha do terapia/: as etiquetas ficam numa faixa acima da linha,
        // e os comandos (com os espaços antes do texto) somem da linha, que fica só com o texto.
        const espaco = /^[ \t]*/.exec(state.doc.sliceString(t.ate, linha.to))![0].length
        decoracoes.push(
          Decoration.widget({
            widget: new EtiquetasWidget(t.hora, t.humor, t.terapia, t.lembrete, true),
            block: true,
            side: -1,
          }).range(linha.from),
        )
        decoracoes.push(Decoration.replace({}).range(linha.from, t.ate + espaco))
        continue
      }
      if (t.linhaInteira) decoracoes.push(linhaDeEtiquetas.range(linha.from))
      decoracoes.push(Decoration.replace({ widget: new EtiquetasWidget(t.hora, t.humor, t.terapia, t.lembrete) }).range(t.de, t.ate))
    }
  }
  return Decoration.set(decoracoes, true)
}

type EtiquetaTocada = 'hora' | 'humor' | 'terapia' | 'lembrete' | null

/**
 * A fileira de etiquetas que começa em `inicio`. A faixa acima da linha (tópico com texto na mesma
 * linha) fica no começo da linha, antes de eventuais espaços: também vale.
 */
function etiquetaQueComecaEm(texto: string, inicio: number, diaFuturo: boolean) {
  const trecho = calcularTrechos(texto, [], diaFuturo).find(
    (t) => t.tipo === 'etiqueta' && t.de >= inicio && /^[ \t]*$/.test(texto.slice(inicio, t.de)),
  )
  return trecho && trecho.tipo === 'etiqueta' ? trecho : null
}

/**
 * Onde pôr o cursor ao tocar numa etiqueta: logo depois do comando tocado
 * (ex.: depois do 4 em `humor/4`), para a pessoa já poder trocar o valor.
 */
export function posicaoAoTocar(
  texto: string,
  inicioDaEtiqueta: number,
  tocou: EtiquetaTocada,
  diaFuturo = false,
): number | null {
  const trecho = etiquetaQueComecaEm(texto, inicioDaEtiqueta, diaFuturo)
  if (!trecho) return null
  if (tocou === 'hora' && trecho.fimHora !== null) return trecho.fimHora
  if (tocou === 'humor' && trecho.fimHumor !== null) return trecho.fimHumor
  if (tocou === 'terapia' && trecho.fimTerapia !== null) return trecho.fimTerapia
  if (tocou === 'lembrete' && trecho.fimLembrete !== null) return trecho.fimLembrete
  return trecho.ate
}

/**
 * Função pura: a troca que marca o tópico como falado (T vira F) ou desmarca (F vira T), para o
 * comando `terapia/` que começa em `inicioDoComando`. Sem letra (`terapia/`), o tópico é aberto:
 * ganha `(F)`.
 */
export function trocaDaLetraDaTerapia(
  texto: string,
  inicioDoComando: number,
): { de: number; ate: number; inserir: string } | null {
  const comando = /^terapia(?:\(([^)]*)\))?\//i.exec(texto.slice(inicioDoComando))
  if (!comando) return null
  const fimDaPalavra = inicioDoComando + 'terapia'.length
  if (comando[1] === undefined) return { de: fimDaPalavra, ate: fimDaPalavra, inserir: '(F)' }
  const aberto = comando[1].trim().toUpperCase() !== 'F'
  return { de: fimDaPalavra, ate: fimDaPalavra + comando[1].length + 2, inserir: aberto ? '(F)' : '(T)' }
}

/** Se o toque foi numa etiqueta (ou na linha do fim da terapia), a posição do cursor para ela; senão, null. */
export function posicaoDoToqueNaEtiqueta(evento: MouseEvent, view: EditorView): number | null {
  const alvo = evento.target instanceof Element ? evento.target : null
  // A linha do /terapia: o cursor vai para o fim dela, e ela volta a aparecer como texto.
  const fim = alvo?.closest('.fim-terapia')
  if (fim) return view.state.doc.lineAt(view.posAtDOM(fim)).to
  const fileira = alvo?.closest('.etiquetas')
  if (!fileira) return null
  const tocou: EtiquetaTocada = alvo?.closest('.etiqueta--hora')
    ? 'hora'
    : alvo?.closest('.etiqueta--humor')
      ? 'humor'
      : alvo?.closest('.etiqueta-terapia')
        ? 'terapia'
        : alvo?.closest('.etiqueta--lembrete')
          ? 'lembrete'
          : null
  return posicaoAoTocar(view.state.doc.toString(), view.posAtDOM(fileira), tocou, view.state.facet(ehDiaFuturo))
}

/** Tocou no círculo da terapia: troca a letra no texto (marca ou desmarca como falado). */
function alternarTopicoTocado(alvo: Element, view: EditorView): boolean {
  const fileira = alvo.closest('.etiquetas')
  if (!fileira) return false
  const texto = view.state.doc.toString()
  const etiqueta = etiquetaQueComecaEm(texto, view.posAtDOM(fileira), view.state.facet(ehDiaFuturo))
  if (!etiqueta || etiqueta.inicioTerapia === null) return false
  const troca = trocaDaLetraDaTerapia(texto, etiqueta.inicioTerapia)
  if (!troca) return false
  view.dispatch({ changes: { from: troca.de, to: troca.ate, insert: troca.inserir }, userEvent: 'input.botao' })
  return true
}

/** O círculo da terapia tocado, se for o caso. */
const circuloTocado = (evento: Event) =>
  evento.target instanceof Element ? evento.target.closest('.etiqueta-terapia__circulo') : null

const aoTocarNaEtiqueta = EditorView.domEventHandlers({
  mousedown(evento, view) {
    // O círculo só marca e desmarca, nos dois modos, sem mexer no cursor nem no teclado.
    const circulo = circuloTocado(evento)
    if (circulo) {
      evento.preventDefault()
      alternarTopicoTocado(circulo, view)
      return true
    }
    // No modo ler, quem cuida do toque é o editor (ele passa para o modo escrever).
    if (view.state.facet(modoLeitura)) return false
    const pos = posicaoDoToqueNaEtiqueta(evento, view)
    if (pos === null) return false
    evento.preventDefault()
    view.focus()
    view.dispatch({ selection: { anchor: pos } })
    return true
  },
  // O clique que vem depois do toque no círculo não passa para o modo escrever.
  click(evento) {
    return circuloTocado(evento) !== null
  },
})

/** Extensão do CodeMirror que liga as etiquetas. */
export function etiquetas(): Extension {
  return [
    StateField.define<DecorationSet>({
      create: decorar,
      update: (atual, tr) => (tr.docChanged || tr.selection || tr.reconfigured ? decorar(tr.state) : atual),
      provide: (campo) => EditorView.decorations.from(campo),
    }),
    aoTocarNaEtiqueta,
  ]
}
