// O lembrete que o pop-up "Novo lembrete" escreve (regra do PRODUTO.md, seção Lembrete).
// Função pura: não lê nem salva nada.
import { parse } from '../parser/index.ts'

/** A linha (a partir de 0) logo depois dos lembretes que já estão no topo do texto, um atrás do outro, fechados. */
export function fimDaFilaDoTopo(texto: string): number {
  let topo = 0
  for (const l of parse(texto).lembretes) {
    if (l.linhaInicial !== topo || !l.fechado) break
    topo = l.linhaFinal + 1
  }
  return topo
}

/**
 * O texto do dia com o lembrete do pop-up no topo, depois dos lembretes que já estão lá:
 *   hora/12:00 lembrete/ Título
 *   Nota
 *   /lembrete
 * Sem hora, o hora/ não entra. Linhas em branco na nota saem (elas fechariam o lembrete).
 * Devolve null se o título estiver vazio.
 */
export function textoComLembreteNovo(texto: string, titulo: string, nota: string, hora: string | null): string | null {
  const nome = titulo.replace(/\s+/g, ' ').trim()
  if (nome === '') return null
  const linhasDaNota = nota
    .split('\n')
    .map((l) => l.trimEnd())
    .filter((l) => l.trim() !== '')
  const lembrete = [`${hora ? `hora/${hora} ` : ''}lembrete/ ${nome}`, ...linhasDaNota, '/lembrete']
  if (texto === '') return lembrete.join('\n')
  const linhas = texto.split('\n')
  linhas.splice(fimDaFilaDoTopo(texto), 0, ...lembrete)
  return linhas.join('\n')
}
