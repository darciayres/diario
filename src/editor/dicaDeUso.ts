// Dica de uso dos comandos ainda vazios (regra do PRODUTO.md): no modo escrever, com o cursor logo
// depois de um comando sem valor, o app mostra, na cor do "Escreva aqui...", como usar o comando.
// A dica não entra no texto e some assim que a pessoa escreve.
// Vale para hora/, humor/, terapia(T)/ e lembrete/.
import { type Extension } from '@codemirror/state'
import { Decoration, EditorView, WidgetType } from '@codemirror/view'
import { comandosDaLinha, lembreteDaLinha, terapiaDaLinha } from '../parser/index.ts'
import { diaFuturo as ehDiaFuturo, modoLeitura } from './modo.ts'

const DICAS = {
  hora: 'a hora, como 14:30',
  humor: 'seu humor de 1 a 5',
  terapia: 'o assunto para a terapia',
  lembrete: 'o que lembrar',
} as const

/**
 * Função pura: a dica a mostrar com o cursor em `cursor`, ou null. Só aparece com o cursor logo
 * depois de um comando ainda vazio. Num dia futuro, humor/ não ganha dica (lá ele é erro).
 */
export function dicaNoCursor(texto: string, cursor: number, diaFuturo = false): { pos: number; texto: string } | null {
  const inicio = texto.lastIndexOf('\n', cursor - 1) + 1
  const fimDaQuebra = texto.indexOf('\n', cursor)
  const linha = texto.slice(inicio, fimDaQuebra === -1 ? texto.length : fimDaQuebra)
  // terapia/ (com ou sem letra) ainda sem nada escrito depois dele.
  const terapia = terapiaDaLinha(linha)
  if (terapia && terapia.resto === '' && inicio + terapia.ate === cursor) {
    return { pos: cursor, texto: ' ' + DICAS.terapia }
  }
  const lembrete = lembreteDaLinha(linha)
  if (lembrete && lembrete.resto === '' && inicio + lembrete.ate === cursor) {
    return { pos: cursor, texto: ' ' + DICAS.lembrete }
  }
  const comando = comandosDaLinha(linha).find((c) => c.valor === '' && inicio + c.ate === cursor)
  if (!comando) return null
  if (comando.tipo === 'humor' && diaFuturo) return null
  // Se o comando não termina em espaço (ex.: "humor/"), a dica ganha um espaço antes.
  const espaco = /\s$/.test(linha.slice(0, comando.ate)) ? '' : ' '
  return { pos: cursor, texto: espaco + DICAS[comando.tipo] }
}

class DicaWidget extends WidgetType {
  texto: string
  constructor(texto: string) {
    super()
    this.texto = texto
  }
  eq(outro: DicaWidget) {
    return outro.texto === this.texto
  }
  toDOM() {
    const dica = document.createElement('span')
    dica.className = 'dica-de-uso'
    dica.setAttribute('aria-hidden', 'true')
    dica.textContent = this.texto
    return dica
  }
  ignoreEvent() {
    return true
  }
}

const decoracoes = EditorView.decorations.compute(['doc', 'selection', modoLeitura], (state) => {
  // Só no modo escrever, com o cursor (sem trecho selecionado).
  const selecao = state.selection.main
  if (state.facet(modoLeitura) || !selecao.empty) return Decoration.none
  const dica = dicaNoCursor(state.doc.toString(), selecao.head, state.facet(ehDiaFuturo))
  if (!dica) return Decoration.none
  return Decoration.set([Decoration.widget({ widget: new DicaWidget(dica.texto), side: 1 }).range(dica.pos)])
})

/** Extensão do CodeMirror que mostra a dica de uso. */
export function dicaDeUso(): Extension {
  return decoracoes
}
