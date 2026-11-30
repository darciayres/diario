// Regras do PRODUTO.md para a terapia que a pessoa DIGITA (texto colado nunca é mexido):
// - ao digitar `terapia/`, o app escreve `terapia(T)/`;
// - dois Enters seguidos (uma linha em branco) dentro de um tópico aberto fecham o tópico: o app
//   escreve `/terapia` no começo dessa linha. Num lembrete aberto, o mesmo com `/lembrete`.
import { EditorState, type Extension, type TransactionSpec } from '@codemirror/state'
import { lembreteDaLinha, parse, terapiaDaLinha } from '../parser/index.ts'

/** Início e fim da linha onde está `pos`, e o número dela (a partir de 0). */
function linhaEm(texto: string, pos: number) {
  const inicio = texto.lastIndexOf('\n', pos - 1) + 1
  const quebra = texto.indexOf('\n', pos)
  const fim = quebra === -1 ? texto.length : quebra
  return { inicio, fim, numero: texto.slice(0, inicio).split('\n').length - 1 }
}

/**
 * Função pura: com o cursor logo depois de um `terapia/` sem letra que acabou de ser digitado,
 * devolve onde pôr o "(T)" (antes da barra). Se não for o caso, null.
 */
export function ondeCompletarALetra(texto: string, cursor: number): number | null {
  const linha = linhaEm(texto, cursor)
  const comando = terapiaDaLinha(texto.slice(linha.inicio, linha.fim))
  if (!comando || comando.letra !== null || linha.inicio + comando.ate !== cursor) return null
  return cursor - 1
}

/**
 * Função pura: true se um Enter com o cursor em `cursor` é o segundo Enter seguido dentro de um
 * tópico aberto: a linha do cursor está vazia e o tópico de cima ainda não foi fechado.
 */
export function enterFechaOTopico(texto: string, cursor: number): boolean {
  return fechamentoDoEnter(texto, cursor) === '/terapia'
}

/**
 * Função pura: o fechamento que um Enter com o cursor em `cursor` escreve, se for o segundo Enter
 * seguido dentro de um tópico de terapia (`/terapia`) ou de um lembrete (`/lembrete`) abertos;
 * senão, null. Regras das seções Terapia e Lembrete do PRODUTO.md.
 */
export function fechamentoDoEnter(texto: string, cursor: number): '/terapia' | '/lembrete' | null {
  const linha = linhaEm(texto, cursor)
  if (linha.numero === 0 || texto.slice(linha.inicio, linha.fim).trim() !== '') return null
  const dia = parse(texto)
  const acabouAgora = (t: { fechado: boolean; linhaFinal: number }) => !t.fechado && t.linhaFinal === linha.numero - 1
  if (dia.topicos.some(acabouAgora)) return '/terapia'
  if (dia.lembretes.some(acabouAgora)) return '/lembrete'
  return null
}

/**
 * Função pura: ao fechar com dois Enters um tópico (ou lembrete) que já tinha fechamento mais abaixo
 * (a pessoa deu os Enters no meio dele), esse fechamento antigo ficaria solto. Devolve o trecho dele
 * para tirar (a linha e uma quebra de linha), ou null se não há. `linha` é a linha vazia (a partir de 0).
 */
export function fechamentoAntigoDepois(
  texto: string,
  linha: number,
  fecha: '/terapia' | '/lembrete',
): { de: number; ate: number } | null {
  const linhas = texto.split('\n')
  let inicio = linhas.slice(0, linha + 1).reduce((soma, l) => soma + l.length + 1, 0)
  for (let n = linha + 1; n < linhas.length; n++) {
    const conteudo = linhas[n]
    // Um terapia/ ou lembrete/ novo: o que vem depois já é de outro tópico ou lembrete.
    if (terapiaDaLinha(conteudo) || lembreteDaLinha(conteudo)) return null
    if (conteudo.trim().toLowerCase() === fecha) {
      return n < linhas.length - 1 ? { de: inicio, ate: inicio + conteudo.length + 1 } : { de: inicio - 1, ate: inicio + conteudo.length }
    }
    // Uma linha em branco já separava o tópico do resto: dali para baixo não é mais dele.
    if (conteudo.trim() === '') return null
    inicio += conteudo.length + 1
  }
  return null
}

/** Só o que a pessoa digita: texto colado, arrastado ou escrito por um botão fica como está. */
function foiDigitado(tr: Parameters<Parameters<typeof EditorState.transactionFilter.of>[0]>[0]): boolean {
  if (tr.isUserEvent('input.paste') || tr.isUserEvent('input.drop') || tr.isUserEvent('input.botao')) return false
  return tr.isUserEvent('input')
}

export function regrasDaTerapia(): Extension {
  return EditorState.transactionFilter.of((tr) => {
    if (!tr.docChanged || !foiDigitado(tr)) return tr
    // Só uma troca de cada vez (uma tecla, ou uma palavra que o teclado completou ou corrigiu).
    const trocas: { de: number; ate: number; fimNoNovo: number; texto: string }[] = []
    tr.changes.iterChanges((de, ate, _deNoNovo, fimNoNovo, inserido) =>
      trocas.push({ de, ate, fimNoNovo, texto: inserido.toString() }),
    )
    if (trocas.length !== 1) return tr
    const { de, ate, fimNoNovo, texto } = trocas[0]

    // Segundo Enter seguido dentro de um tópico ou lembrete aberto: a linha vazia vira o fechamento.
    const fecha = de === ate && /^\n\s*$/.test(texto) ? fechamentoDoEnter(tr.startState.doc.toString(), de) : null
    if (fecha) {
      const linha = tr.startState.doc.lineAt(de)
      // Se o tópico já tinha fechamento mais abaixo, ele sai (senão ficaria um /terapia solto).
      const antigo = fechamentoAntigoDepois(tr.startState.doc.toString(), linha.number - 1, fecha)
      const fechamento: TransactionSpec = {
        changes: [
          { from: linha.from, to: linha.to, insert: `${fecha}\n` },
          ...(antigo ? [{ from: antigo.de, to: antigo.ate }] : []),
        ],
        selection: { anchor: linha.from + fecha.length + 1 },
        scrollIntoView: true,
        userEvent: 'input.terapia',
      }
      return fechamento
    }

    // Acabou de digitar a barra de um terapia/ (o teclado pode mandar mais letras junto): o app
    // escreve terapia(T)/.
    if (texto.endsWith('/')) {
      const cursor = fimNoNovo
      const onde = ondeCompletarALetra(tr.newDoc.toString(), cursor)
      if (onde !== null) {
        return [tr, { changes: { from: onde, insert: '(T)' }, selection: { anchor: cursor + 3 }, sequential: true }]
      }
    }
    return tr
  })
}
