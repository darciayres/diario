// Os tópicos de terapia de todos os dias, para o card Tópicos de terapia da Centralizadora
// (regras do PRODUTO.md, seção Terapia). Funções puras: não leem nem salvam nada.
import type { RegistroDia } from '../armazenamento/dia.ts'
import { trocaDaLetraDaTerapia } from '../editor/etiquetas.ts'
import { parse } from '../parser/index.ts'

export type ItemDaLista = {
  /** O dia do tópico, no formato AAAA-MM-DD. */
  data: string
  /** true para um tópico aberto (T); false para um concluído (F). */
  aberto: boolean
  /** O texto do tópico numa linha só (as quebras de linha viram espaço). */
  texto: string
  /** A linha do texto do dia onde o tópico começa (a partir de 0). */
  linha: number
  /** Onde começa o comando `terapia/` no texto do dia (para trocar a letra). */
  inicioDoComando: number
}

/** Os tópicos de um dia, do mais novo (mais embaixo no texto) para o mais antigo. */
export function topicosDoDia(data: string, texto: string, hoje: string): ItemDaLista[] {
  const inicioDaLinha: number[] = []
  let pos = 0
  for (const linha of texto.split('\n')) {
    inicioDaLinha.push(pos)
    pos += linha.length + 1
  }
  return parse(texto, { diaFuturo: data > hoje })
    .topicos.map((t) => ({
      data,
      aberto: t.aberto,
      texto: t.texto.replace(/\s+/g, ' ').trim(),
      linha: t.linhaInicial,
      inicioDoComando: inicioDaLinha[t.linhaInicial] + t.colunas.de,
    }))
    .reverse()
}

/** Os tópicos de todos os dias: o mais novo em cima (dia mais recente e, no mesmo dia, mais embaixo no texto). */
export function topicosDeTodosOsDias(dias: readonly RegistroDia[], hoje: string): ItemDaLista[] {
  return [...dias]
    .sort((a, b) => (a.data < b.data ? 1 : a.data > b.data ? -1 : 0))
    .flatMap((dia) => topicosDoDia(dia.data, dia.texto, hoje))
}

/**
 * O texto do dia com o tópico marcado como concluído (T vira F) ou devolvido para abertos
 * (F vira T). Devolve null se o comando não está mais onde estava (o texto mudou).
 */
export function textoComTopicoTrocado(texto: string, inicioDoComando: number): string | null {
  const troca = trocaDaLetraDaTerapia(texto, inicioDoComando)
  if (!troca) return null
  return texto.slice(0, troca.de) + troca.inserir + texto.slice(troca.ate)
}

/**
 * O texto de hoje com o tópico do pop-up "Tópico de terapia" acrescentado no fim, como um momento
 * novo com a hora atual, numa fileira só (regra do PRODUTO.md):
 *   hora/14:32 humor/1 terapia(T)/ Texto do tópico
 *   /terapia
 * Sem humor, o humor/ não entra. Linhas em branco no meio do texto saem (elas fechariam o tópico).
 * Devolve null se o texto do tópico estiver vazio.
 */
export function textoComTopicoNovo(texto: string, topico: string, humor: number | null, hora: string): string | null {
  const linhas = topico
    .split('\n')
    .map((l) => l.trimEnd())
    .filter((l) => l.trim() !== '')
  if (linhas.length === 0) return null
  const comandos = [`hora/${hora}`, humor !== null ? `humor/${humor}` : null, 'terapia(T)/'].filter(Boolean).join(' ')
  const momento = [`${comandos} ${linhas[0].trim()}`, ...linhas.slice(1), '/terapia'].join('\n')
  if (texto.trim() === '') return momento
  return `${texto.replace(/\s+$/, '')}\n${momento}`
}

/** A data como aparece na lista: 29/11/26. */
export function dataCurta(data: string): string {
  const [ano, mes, dia] = data.split('-')
  return `${dia}/${mes}/${ano.slice(2)}`
}
