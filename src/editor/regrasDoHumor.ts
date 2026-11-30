// Liga ao editor as regras do humor digitado e as da hora e do humor digitados dentro de um tópico
// de terapia: o editor guarda as linhas onde a pessoa digitou um desses comandos e, quando o cursor
// sai da linha (Enter, toque em outro lugar ou saída do app), arruma o texto como manda o PRODUTO.md.
// Texto colado e o que os botões escrevem não entram aqui.
import { Annotation, type Extension, type Transaction } from '@codemirror/state'
import { ViewPlugin, type EditorView, type ViewUpdate } from '@codemirror/view'
import { comandosDaLinha } from '../parser/index.ts'
import { arrumarHumorDigitado } from './arrumarHumor.ts'
import { levarParaOTopico } from './levarParaOTopico.ts'
import { lembreteDaLinhaDoTexto, levarLembreteParaOTopo } from './regrasDoLembrete.ts'

// Um hora/ ou humor/ em qualquer lugar da linha (no texto de um tópico, ele vale mesmo no meio da frase).
const COMANDO_EM_QUALQUER_LUGAR = /(hora|humor)\/[ \t]*\S*/gi

/** Marca as mudanças feitas por estas regras, para não serem tratadas como digitação. */
export const arrumadoPeloEditor = Annotation.define<boolean>()

/** true quando a mudança veio da pessoa digitando ou apagando (não de colar, arrastar ou de um botão). */
export function foiDigitado(tr: Transaction): boolean {
  if (tr.annotation(arrumadoPeloEditor)) return false
  if (tr.isUserEvent('input.paste') || tr.isUserEvent('input.drop') || tr.isUserEvent('input.botao')) return false
  return tr.isUserEvent('input') || tr.isUserEvent('delete')
}

type Opcoes = {
  /** Hora atual no formato HH:MM. */
  horaAtual: () => string
  /** false em dias que não são hoje: aí o editor não mexe no humor digitado (veja o PRODUTO.md). */
  hoje: boolean
  /** true num dia futuro: lá o humor/ é erro e não é levado para o tópico. */
  diaFuturo?: boolean
}

export function regrasDoHumor({ horaAtual, hoje, diaFuturo = false }: Opcoes): Extension {
  return ViewPlugin.fromClass(
    class {
      view: EditorView
      // Início das linhas onde a pessoa digitou um humor e que ainda não foram arrumadas.
      pendentes: number[] = []
      // Posições dentro de lembretes onde a pessoa digitou: o lembrete vai para o topo quando o cursor sai dele.
      lembretesPendentes: number[] = []
      aoEsconder = () => {
        // Saindo do app: arruma na hora, antes de o texto ser salvo.
        if (document.visibilityState === 'hidden') this.arrumar(true)
      }

      constructor(view: EditorView) {
        this.view = view
        document.addEventListener('visibilitychange', this.aoEsconder)
      }

      update(u: ViewUpdate) {
        if (u.docChanged) {
          this.pendentes = this.pendentes.map((p) => u.changes.mapPos(p))
          this.lembretesPendentes = this.lembretesPendentes.map((p) => u.changes.mapPos(p))
          if (u.transactions.some(foiDigitado)) {
            u.changes.iterChangedRanges((_deA, _ateA, de, ate) => {
              const doc = u.state.doc
              // Digitou dentro de um lembrete (um Enter também conta): ele vai para o topo depois.
              if (lembreteDaLinhaDoTexto(doc.toString(), doc.lineAt(de).number - 1)) this.lembretesPendentes.push(de)
              // Um Enter sozinho não conta como "escrever o humor" (senão um humor colado
              // seria mexido só porque a pessoa apertou Enter depois dele).
              if (de !== ate && doc.sliceString(de, ate).trim() === '') return
              for (let n = doc.lineAt(de).number; n <= doc.lineAt(ate).number; n++) {
                const linha = doc.line(n)
                // Só conta se a mudança encostou no próprio comando de humor (no começo da linha) ou
                // num hora/ ou humor/ em qualquer lugar dela (para a regra do tópico de terapia).
                const encostou = (c: { de: number; ate: number }) => de <= linha.from + c.ate && ate >= linha.from + c.de
                const mexeuNoHumor = comandosDaLinha(linha.text).some((c) => c.tipo === 'humor' && encostou(c))
                const mexeuNumComando = [...linha.text.matchAll(COMANDO_EM_QUALQUER_LUGAR)].some((m) =>
                  encostou({ de: m.index, ate: m.index + m[0].length }),
                )
                if ((mexeuNoHumor || mexeuNumComando) && !this.pendentes.includes(linha.from)) this.pendentes.push(linha.from)
              }
            })
          }
        }
        const temPendentes = this.pendentes.length || this.lembretesPendentes.length
        if (temPendentes && (u.selectionSet || u.focusChanged || u.docChanged)) {
          // Não dá para mudar o texto no meio de uma atualização; arruma logo em seguida.
          queueMicrotask(() => this.arrumar(false))
        }
      }

      /** Arruma as linhas pendentes que o cursor já deixou (ou todas, ao sair do app). */
      arrumar(todas: boolean) {
        for (let voltas = 0; voltas < 50 && this.pendentes.length; voltas++) {
          const { state } = this.view
          const doc = state.doc
          this.pendentes = this.pendentes.filter((p) => p <= doc.length)
          const linhaDoCursor = !todas && this.view.hasFocus ? doc.lineAt(state.selection.main.head).number : -1
          const i = this.pendentes.findIndex((p) => doc.lineAt(p).number !== linhaDoCursor)
          if (i === -1) break
          const [pos] = this.pendentes.splice(i, 1)
          const linha = doc.lineAt(pos)
          const texto = doc.toString()
          // Primeiro a regra do tópico de terapia; se ela não se aplica, a do humor.
          const mudancas =
            levarParaOTopico(texto, linha.number - 1, { horaAtual: horaAtual(), hoje, diaFuturo }) ??
            arrumarHumorDigitado(texto, linha.number - 1, horaAtual(), hoje)
          if (mudancas) this.aplicar(mudancas)
        }
        this.arrumarLembretes(todas)
      }

      /** Leva para o topo os lembretes em que a pessoa digitou e que o cursor já deixou. */
      arrumarLembretes(todas: boolean) {
        for (let voltas = 0; voltas < 50 && this.lembretesPendentes.length; voltas++) {
          const { state } = this.view
          const doc = state.doc
          const texto = doc.toString()
          const linhaDoCursor = !todas && this.view.hasFocus ? doc.lineAt(state.selection.main.head).number - 1 : -1
          const pos = Math.min(this.lembretesPendentes.shift()!, doc.length)
          const lembrete = lembreteDaLinhaDoTexto(texto, doc.lineAt(pos).number - 1)
          if (!lembrete) continue
          // O cursor ainda está no lembrete: espera ele sair. A linha vazia logo abaixo de um lembrete
          // aberto também conta (é a do primeiro Enter: a pessoa pode continuar escrevendo nele).
          const naLinhaVaziaDeBaixo =
            !lembrete.fechado &&
            linhaDoCursor === lembrete.linhaFinal + 1 &&
            doc.line(linhaDoCursor + 1).text.trim() === ''
          if ((linhaDoCursor >= lembrete.linhaInicial && linhaDoCursor <= lembrete.linhaFinal) || naLinhaVaziaDeBaixo) {
            this.lembretesPendentes = [...new Set([pos, ...this.lembretesPendentes])]
            return
          }
          // Outras posições do mesmo lembrete não precisam de outra volta.
          this.lembretesPendentes = this.lembretesPendentes.filter((p) => {
            const n = doc.lineAt(Math.min(p, doc.length)).number - 1
            return n < lembrete.linhaInicial || n > lembrete.linhaFinal
          })
          const mudancas = levarLembreteParaOTopo(texto, lembrete.linhaInicial)
          if (mudancas) this.aplicar(mudancas)
        }
      }

      aplicar(mudancas: { de: number; ate: number; inserir: string }[]) {
        this.view.dispatch({
          changes: mudancas.map((m) => ({ from: m.de, to: m.ate, insert: m.inserir })),
          annotations: arrumadoPeloEditor.of(true),
          userEvent: 'input.arrumar',
        })
      }

      destroy() {
        document.removeEventListener('visibilitychange', this.aoEsconder)
      }
    },
  )
}
