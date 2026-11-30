// Regra do PRODUTO.md (seção Terapia, "Hora e humor dentro do tópico") para o que a pessoa DIGITA:
// um hora/ ou humor/ escrito no texto de um tópico vai para antes do terapia/, na linha dele.
// Assim, todas as etiquetas do tópico ficam na mesma fileira.
// Função pura: recebe o texto e a linha onde a pessoa digitou e devolve as mudanças a fazer.
// O editor chama isto quando o cursor sai da linha (como na regra do humor).
import { comandosDaLinha, fimDosComandos, parse } from '../parser/index.ts'
import { aplicarMudancas, arrumarHumorDigitado, type Mudanca } from './arrumarHumor.ts'

const HORARIO = /^([01]?\d|2[0-3]):[0-5]\d$/
// Um hora/ ou humor/ no meio do texto: depois de um espaço (ou no começo), com o valor logo depois.
const COMANDO_NO_TEXTO = /(^|[ \t])(hora|humor)\/[ \t]*(\S*)/gi

type Opcoes = {
  /** Hora atual no formato HH:MM (para a regra do humor, no dia de hoje). */
  horaAtual: string
  /** true no dia de hoje: depois de levar o humor, vale a regra do humor. */
  hoje: boolean
  /** true num dia futuro: lá o humor/ é erro e não é levado. */
  diaFuturo: boolean
}

/**
 * Se a linha `linha` (a partir de 0) está no texto de um tópico de terapia e tem um hora/ ou humor/
 * com valor válido, leva esses comandos para antes do terapia/. No texto de um lembrete, faz o mesmo
 * só com o hora/ (a hora do lembrete; lá, o humor/ fica como texto). Devolve null quando não há nada a fazer.
 */
export function levarParaOTopico(texto: string, linha: number, { horaAtual, hoje, diaFuturo }: Opcoes): Mudanca[] | null {
  const linhas = texto.split('\n')
  if (linha < 0 || linha >= linhas.length) return null
  const dia = parse(texto, { diaFuturo })
  const contem = (t: { linhaInicial: number; linhaFinal: number; fechado: boolean }) =>
    t.linhaInicial <= linha && linha <= (t.fechado ? t.linhaFinal - 1 : t.linhaFinal)
  const topico = dia.topicos.find(contem) ?? dia.lembretes.find(contem)
  if (!topico) return null
  const ehLembrete = !('aberto' in topico)

  const conteudo = linhas[linha]
  // Na linha do terapia/, o texto do tópico começa depois dos comandos; nas de baixo, a linha toda é texto.
  const desde = linha === topico.linhaInicial ? fimDosComandos(conteudo) : 0
  // O que a linha do terapia/ já tem: um segundo hora/ (ou humor/) fica onde está.
  const jaTem = new Set<string>(comandosDaLinha(linhas[topico.linhaInicial]).map((c) => c.tipo))

  const levados: { tipo: 'hora' | 'humor'; valor: string; de: number; ate: number }[] = []
  for (const achado of conteudo.slice(desde).matchAll(COMANDO_NO_TEXTO)) {
    const tipo = achado[2].toLowerCase() as 'hora' | 'humor'
    const valor = achado[3]
    const valido = tipo === 'hora' ? HORARIO.test(valor) : !ehLembrete && !diaFuturo && /^[1-5]$/.test(valor)
    if (!valido || jaTem.has(tipo)) continue
    jaTem.add(tipo)
    const de = desde + achado.index + achado[1].length
    levados.push({ tipo, valor, de, ate: desde + achado.index + achado[0].length })
  }
  if (levados.length === 0) return null

  // Tira os comandos da linha, cada um com um espaço em volta (o de antes, ou senão o de depois).
  let novaLinha = conteudo
  for (const c of [...levados].sort((a, b) => b.de - a.de)) {
    let de = c.de
    let ate = c.ate
    if (de > 0 && /[ \t]/.test(novaLinha[de - 1])) de--
    else if (ate < novaLinha.length && /[ \t]/.test(novaLinha[ate])) ate++
    novaLinha = novaLinha.slice(0, de) + novaLinha.slice(ate)
  }
  const novas = [...linhas]
  // Uma linha de baixo que ficou vazia some (na linha do terapia/, sempre sobra o comando).
  if (linha !== topico.linhaInicial && novaLinha.trim() === '') novas.splice(linha, 1)
  else novas[linha] = novaLinha.trimEnd()

  // Põe os comandos antes do terapia/, na ordem hora e humor.
  const comandos = levados
    .sort((a, b) => (a.tipo === b.tipo ? 0 : a.tipo === 'hora' ? -1 : 1))
    .map((c) => `${c.tipo}/${c.valor} `)
    .join('')
  const linhaDoTopico = novas[topico.linhaInicial]
  novas[topico.linhaInicial] =
    linhaDoTopico.slice(0, topico.colunas.de) + comandos + linhaDoTopico.slice(topico.colunas.de)
  let novoTexto = novas.join('\n')

  // No dia de hoje, depois disso vale a regra do humor (ex.: um humor sem hora ganha a hora atual).
  if (!ehLembrete && levados.some((c) => c.tipo === 'humor')) {
    const doHumor = arrumarHumorDigitado(novoTexto, topico.linhaInicial, horaAtual, hoje)
    if (doHumor) novoTexto = aplicarMudancas(novoTexto, doHumor)
  }

  // Uma troca só: do primeiro ao último caractere que mudou.
  let comeco = 0
  while (comeco < texto.length && comeco < novoTexto.length && texto[comeco] === novoTexto[comeco]) comeco++
  let fimVelho = texto.length
  let fimNovo = novoTexto.length
  while (fimVelho > comeco && fimNovo > comeco && texto[fimVelho - 1] === novoTexto[fimNovo - 1]) {
    fimVelho--
    fimNovo--
  }
  return [{ de: comeco, ate: fimVelho, inserir: novoTexto.slice(comeco, fimNovo) }]
}
