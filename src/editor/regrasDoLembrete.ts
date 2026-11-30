// Regra do PRODUTO.md (seção Lembrete, "No topo") para o lembrete que a pessoa DIGITA:
// o lembrete inteiro (do lembrete/ até o /lembrete) vai para o começo do texto do dia, depois dos
// lembretes que já estão lá, assim que o cursor sai dele. Texto colado nunca é mexido.
// Função pura: recebe o texto e uma linha do lembrete e devolve a mudança a fazer.
import { parse, type Lembrete } from '../parser/index.ts'
import type { Mudanca } from './arrumarHumor.ts'

/** O lembrete que contém a linha `linha` (a partir de 0), contando a linha do /lembrete. */
export function lembreteDaLinhaDoTexto(texto: string, linha: number): Lembrete | null {
  return parse(texto).lembretes.find((l) => l.linhaInicial <= linha && linha <= l.linhaFinal) ?? null
}

/**
 * Leva para o topo o lembrete que contém a linha `linha`. Se ele já está no topo (logo no começo
 * do texto, ou logo depois dos lembretes que já estão lá), devolve null. Um lembrete sem
 * `/lembrete` ganha o fechamento, para não engolir o texto que vem depois dele no topo.
 */
export function levarLembreteParaOTopo(texto: string, linha: number): Mudanca[] | null {
  const linhas = texto.split('\n')
  const lembretes = parse(texto).lembretes
  const lembrete = lembretes.find((l) => l.linhaInicial <= linha && linha <= l.linhaFinal)
  if (!lembrete) return null

  // Onde termina a fila de lembretes do topo: cada um começa onde o anterior acabou, fechado.
  let topo = 0
  for (const l of lembretes) {
    if (l.linhaInicial !== topo || !l.fechado) break
    topo = l.linhaFinal + 1
  }
  // Já está no topo: na fila dos que estão lá, ou logo depois dela.
  if (lembrete.linhaInicial <= topo) return null

  // Duas trocas pequenas (e não o texto inteiro), para o cursor ficar onde estava.
  const inicioDa = (n: number) => linhas.slice(0, n).reduce((soma, l) => soma + l.length + 1, 0)
  const doLembrete = linhas.slice(lembrete.linhaInicial, lembrete.linhaFinal + 1)
  if (!lembrete.fechado) doLembrete.push('/lembrete')
  const por: Mudanca = { de: inicioDa(topo), ate: inicioDa(topo), inserir: doLembrete.join('\n') + '\n' }
  // Tira as linhas do lembrete com a quebra de linha depois delas (ou a de antes, se ele está no fim).
  const tirar: Mudanca =
    lembrete.linhaFinal < linhas.length - 1
      ? { de: inicioDa(lembrete.linhaInicial), ate: inicioDa(lembrete.linhaFinal + 1), inserir: '' }
      : { de: inicioDa(lembrete.linhaInicial) - 1, ate: texto.length, inserir: '' }
  return [por, tirar]
}
