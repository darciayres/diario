// Parser do texto do dia. Função pura: só lê o texto, não mexe em tela nem em armazenamento.

/** Onde um comando está dentro da linha: da coluna `de` até a coluna `ate` (sem incluir). */
export type Colunas = { de: number; ate: number }

export type Bloco = {
  /** "HH:MM" quando o bloco foi aberto por `hora/`; null no bloco sem horário. */
  hora: string | null
  /** Humor de 1 a 5, ou null se o bloco não tem humor. */
  humor: number | null
  /** Linha (começando em 0) onde o bloco começa. Num bloco com hora, é a linha do `hora/`. */
  linhaInicial: number
  /** Linha (começando em 0) do `humor/N` deste bloco, ou null. */
  linhaHumor: number | null
  /** Posição do `hora/` dentro da linha inicial, ou null. */
  colunasHora: Colunas | null
  /** Posição do `humor/` dentro da linha do humor, ou null. */
  colunasHumor: Colunas | null
  /** true se o bloco foi aberto por um segundo `humor/` sem `hora/` entre eles. */
  abertoPorHumorDuplicado: boolean
}

export type Aviso = Colunas & {
  /** Linha (começando em 0) a que o aviso se refere. */
  linha: number
  tipo: 'humor-invalido' | 'hora-invalida' | 'hora-repetida' | 'humor-no-futuro' | 'terapia-letra-invalida'
  mensagem: string
}

/** Um tópico de terapia: `terapia(T)/ Título`, a nota nas linhas seguintes e, ao fim, `/terapia`. */
export type Topico = {
  /** true para tópico aberto (`terapia(T)/` ou `terapia/` sem letra); false para concluído (`terapia(F)/`). */
  aberto: boolean
  /** O texto do tópico: o que vem depois do comando até o fechamento, sem o `/terapia` (pode ser vazio). */
  texto: string
  /** Linha (começando em 0) do comando `terapia/`. */
  linhaInicial: number
  /** Última linha do tópico: a do `/terapia`, se ele foi fechado; se não, a última antes do fim do tópico. */
  linhaFinal: number
  /** true se o tópico termina com `/terapia`. */
  fechado: boolean
  /** Posição do comando `terapia/` na linha inicial. */
  colunas: Colunas
  /** Índice, em `blocos`, do momento a que o tópico pertence (o da linha onde ele começa). */
  bloco: number
}

/**
 * Um lembrete: `lembrete/ Texto`, as linhas seguintes e, ao fim, `/lembrete`. Um `hora/` na linha do
 * `lembrete/` é a hora do lembrete (não abre um momento novo no dia). Regras na seção Lembrete do PRODUTO.md.
 */
export type Lembrete = {
  /** O texto do lembrete: o que vem depois dos comandos até o fechamento, sem o `/lembrete` (pode ser vazio). */
  texto: string
  /** "HH:MM" se a linha do `lembrete/` tem um `hora/` válido; se não, null. */
  hora: string | null
  /** Linha (começando em 0) do comando `lembrete/`. */
  linhaInicial: number
  /** Última linha do lembrete: a do `/lembrete`, se ele foi fechado; se não, a última antes do fim dele. */
  linhaFinal: number
  /** true se o lembrete termina com `/lembrete`. */
  fechado: boolean
  /** Posição do comando `lembrete/` na linha inicial. */
  colunas: Colunas
  /** Posição do `hora/` do lembrete na linha inicial, ou null. */
  colunasHora: Colunas | null
}

export type Dia = {
  blocos: Bloco[]
  avisos: Aviso[]
  topicos: Topico[]
  lembretes: Lembrete[]
}

export type Comando = Colunas & { tipo: 'hora' | 'humor'; valor: string }

// Um comando no começo do que sobrou da linha. Maiúsculas valem, porque o teclado
// do celular costuma começar a linha com maiúscula. O valor nunca é outro comando:
// em "hora/ humor/4", o hora/ fica vazio e o humor/4 continua sendo um comando.
const COMANDO = /^(\s*)(hora|humor)\/\s*(?!(?:hora|humor|lembrete)\/|terapia(?:\([^)]*\))?\/)(\S*)/i
const HORARIO = /^([01]?\d|2[0-3]):([0-5]\d)$/

// O comando de terapia: `terapia/`, `terapia(T)/`, `terapia(F)/` (a letra pode vir em minúscula).
const TERAPIA = /^(\s*)terapia(?:\(([^)]*)\))?\//i
// O fechamento: `/terapia` sozinho na linha.
const FIM_DA_TERAPIA = /^\s*\/terapia\s*$/i
// O comando de lembrete e o fechamento dele: `/lembrete` sozinho na linha.
const LEMBRETE = /^(\s*)lembrete\//i
const FIM_DO_LEMBRETE = /^\s*\/lembrete\s*$/i

/** Um `terapia/` na linha: onde está, a letra escrita entre parênteses (ou null) e o texto depois dele. */
type ComandoTerapia = Colunas & { letra: string | null; resto: string }

/**
 * Os comandos do começo de uma linha: o primeiro precisa começar a linha, e cada um dos outros
 * precisa vir logo depois do anterior, em qualquer ordem (ex.: `terapia(T)/ hora/14:30 humor/2`).
 * Vale no máximo um `terapia/` ou um `lembrete/` por linha. `fim` é onde acabam os comandos e
 * começa o texto comum.
 */
function cadeiaDaLinha(linha: string) {
  const comandos: Comando[] = []
  let terapia: (Colunas & { letra: string | null }) | null = null
  let lembrete: Colunas | null = null
  let pos = 0
  for (;;) {
    const achado = COMANDO.exec(linha.slice(pos))
    if (achado) {
      const de = pos + achado[1].length
      const ate = pos + achado[0].length
      comandos.push({ tipo: achado[2].toLowerCase() as Comando['tipo'], valor: achado[3], de, ate })
      pos = ate
      continue
    }
    const livre: boolean = !terapia && !lembrete
    const daTerapia: RegExpExecArray | null = livre ? TERAPIA.exec(linha.slice(pos)) : null
    if (daTerapia) {
      terapia = { de: pos + daTerapia[1].length, ate: pos + daTerapia[0].length, letra: daTerapia[2] ?? null }
      pos = terapia.ate
      continue
    }
    const doLembrete: RegExpExecArray | null = livre ? LEMBRETE.exec(linha.slice(pos)) : null
    if (!doLembrete) break
    lembrete = { de: pos + doLembrete[1].length, ate: pos + doLembrete[0].length }
    pos = lembrete.ate
  }
  return { comandos, terapia, lembrete, fim: pos }
}

/** Os comandos de hora e humor de uma linha (veja `cadeiaDaLinha`). O que vem depois deles é texto comum. */
export function comandosDaLinha(linha: string): Comando[] {
  return cadeiaDaLinha(linha).comandos
}

/** Onde acabam os comandos do começo da linha (hora, humor, terapia e lembrete) e começa o texto comum. */
export function fimDosComandos(linha: string): number {
  return cadeiaDaLinha(linha).fim
}

/**
 * O comando de terapia da linha, se houver: precisa começar a linha ou vir junto dos comandos de
 * hora e humor dela, antes ou depois deles (ex.: `hora/14:30 humor/2 terapia(T)/ Prazos` ou
 * `terapia(T)/ hora/14:30 humor/2 Prazos`). O texto depois de todos eles já é o texto do tópico.
 */
export function terapiaDaLinha(linha: string): ComandoTerapia | null {
  const { terapia, fim } = cadeiaDaLinha(linha)
  if (!terapia) return null
  return { ...terapia, resto: linha.slice(fim).trim() }
}

/** O comando de lembrete da linha, se houver (com as mesmas regras de posição do `terapia/`), e o texto depois dos comandos. */
export function lembreteDaLinha(linha: string): (Colunas & { resto: string }) | null {
  const { lembrete, fim } = cadeiaDaLinha(linha)
  if (!lembrete) return null
  return { ...lembrete, resto: linha.slice(fim).trim() }
}

export type OpcoesParse = {
  /** true quando o texto é de um dia que ainda não chegou. Nesses dias, `humor/` é sempre erro. */
  diaFuturo?: boolean
}

export function parse(texto: string, { diaFuturo = false }: OpcoesParse = {}): Dia {
  const linhas = texto.split('\n')
  const avisos: Aviso[] = []

  // O dia sempre começa com um bloco sem horário.
  const blocos: Bloco[] = [novoBloco(0, null, null, false)]

  // Os lembretes primeiro: as linhas deles não abrem momentos nem têm humor.
  const lembretes = lembretesDoTexto(linhas, avisos)
  const dentroDeLembrete = new Set<number>()
  for (const l of lembretes) for (let n = l.linhaInicial; n <= l.linhaFinal; n++) dentroDeLembrete.add(n)

  linhas.forEach((linha, i) => {
    if (dentroDeLembrete.has(i)) return
    const comandos = comandosDaLinha(linha)
    const avisar = (c: Comando, tipo: Aviso['tipo'], mensagem: string) =>
      avisos.push({ linha: i, de: c.de, ate: c.ate, tipo, mensagem })

    // Primeiro o hora/: os comandos de uma linha valem juntos, então o humor da
    // mesma linha entra no bloco que o hora/ abre, esteja antes ou depois dele.
    let abriuBloco = false
    for (const c of comandos.filter((c) => c.tipo === 'hora')) {
      const horario = HORARIO.exec(c.valor)
      if (!horario) {
        avisar(c, 'hora-invalida', 'Use a hora assim: hora/14:30')
      } else if (abriuBloco) {
        avisar(c, 'hora-repetida', 'Só vale um hora/ por linha')
      } else {
        const hh = horario[1].padStart(2, '0')
        blocos.push(novoBloco(i, `${hh}:${horario[2]}`, { de: c.de, ate: c.ate }, false))
        abriuBloco = true
      }
    }

    for (const c of comandos.filter((c) => c.tipo === 'humor')) {
      if (diaFuturo) {
        // Ninguém registra como se sente num dia que ainda não chegou: o comando não conta como humor.
        avisar(c, 'humor-no-futuro', 'Não dá para registrar humor num dia que ainda não chegou')
        continue
      }
      if (!/^[1-5]$/.test(c.valor)) {
        avisar(c, 'humor-invalido', 'O humor vai de 1 a 5. Ex.: humor/4')
        continue
      }
      const valor = Number(c.valor)
      const atual = blocos[blocos.length - 1]
      if (atual.humor === null) {
        atual.humor = valor
        atual.linhaHumor = i
        atual.colunasHumor = { de: c.de, ate: c.ate }
      } else {
        // Cada bloco tem no máximo um humor: o segundo abre um momento novo, sem hora.
        // Não é erro e não ganha aviso (regra do PRODUTO.md).
        const novo = novoBloco(i, null, null, true)
        novo.humor = valor
        novo.linhaHumor = i
        novo.colunasHumor = { de: c.de, ate: c.ate }
        blocos.push(novo)
      }
    }
  })

  const topicos = topicosDeTerapia(linhas, blocos, avisos)
  avisos.sort((a, b) => a.linha - b.linha || a.de - b.de)
  return { blocos, avisos, topicos, lembretes }
}

/**
 * Os lembretes do texto (regras do PRODUTO.md, seção Lembrete). Um lembrete começa no `lembrete/` e
 * vai até o `/lembrete` sozinho numa linha. Sem ele, vai até a próxima linha em branco, até um
 * `lembrete/` ou `terapia/` novo, ou até o fim do texto. O `hora/` da linha do `lembrete/` é a hora dele.
 */
function lembretesDoTexto(linhas: string[], avisos: Aviso[]): Lembrete[] {
  const lembretes: Lembrete[] = []
  let atual: Lembrete | null = null
  let primeiraLinha = ''

  const terminar = (linhaFinal: number, fechado: boolean) => {
    if (!atual) return
    atual.linhaFinal = linhaFinal
    atual.fechado = fechado
    const ultimaDoTexto = fechado ? linhaFinal - 1 : linhaFinal
    atual.texto = [primeiraLinha, ...linhas.slice(atual.linhaInicial + 1, ultimaDoTexto + 1)].join('\n').trim()
    lembretes.push(atual)
    atual = null
  }

  linhas.forEach((linha, i) => {
    if (atual && FIM_DO_LEMBRETE.test(linha)) {
      terminar(i, true)
      return
    }
    const cadeia = cadeiaDaLinha(linha)
    if (cadeia.lembrete) {
      terminar(i - 1, false)
      // A hora do lembrete: o primeiro hora/ da linha. Escrito errado, ganha o aviso de sempre.
      const hora = cadeia.comandos.find((c) => c.tipo === 'hora')
      const horario = hora ? HORARIO.exec(hora.valor) : null
      if (hora && !horario) {
        avisos.push({ linha: i, de: hora.de, ate: hora.ate, tipo: 'hora-invalida', mensagem: 'Use a hora assim: hora/14:30' })
      }
      primeiraLinha = linha.slice(cadeia.fim).trim()
      atual = {
        texto: '',
        hora: horario ? `${horario[1].padStart(2, '0')}:${horario[2]}` : null,
        linhaInicial: i,
        linhaFinal: i,
        fechado: false,
        colunas: cadeia.lembrete,
        colunasHora: hora && horario ? { de: hora.de, ate: hora.ate } : null,
      }
      return
    }
    // Um terapia/ novo ou uma linha em branco terminam o lembrete.
    if (atual && (cadeia.terapia || linha.trim() === '')) terminar(i - 1, false)
  })
  terminar(linhas.length - 1, false)
  return lembretes
}

/**
 * Os tópicos de terapia do texto (regras do PRODUTO.md, seção Terapia). Um tópico começa no
 * `terapia/` e vai até o `/terapia` sozinho numa linha. Sem ele, vai até a próxima linha em
 * branco, até um `terapia/` novo (que fecha o anterior e abre outro) ou até o fim do texto.
 */
function topicosDeTerapia(linhas: string[], blocos: Bloco[], avisos: Aviso[]): Topico[] {
  const topicos: Topico[] = []
  let atual: Topico | null = null
  let primeiraLinha = ''

  // Termina o tópico em andamento, com a última linha dele.
  const terminar = (linhaFinal: number, fechado: boolean) => {
    if (!atual) return
    atual.linhaFinal = linhaFinal
    atual.fechado = fechado
    // O texto: o resto da linha do comando e as linhas seguintes, até o fim (sem o /terapia).
    const ultimaDoTexto = fechado ? linhaFinal - 1 : linhaFinal
    atual.texto = [primeiraLinha, ...linhas.slice(atual.linhaInicial + 1, ultimaDoTexto + 1)]
      .join('\n')
      .trim()
    topicos.push(atual)
    atual = null
  }

  linhas.forEach((linha, i) => {
    if (atual && FIM_DA_TERAPIA.test(linha)) {
      terminar(i, true)
      return
    }
    // Um lembrete/ termina o tópico aberto (o lembrete não é parte do tópico).
    if (atual && lembreteDaLinha(linha)) {
      terminar(i - 1, false)
      return
    }
    const comando = terapiaDaLinha(linha)
    if (comando) {
      // Um tópico novo fecha o anterior, que termina na linha de cima.
      terminar(i - 1, false)
      const letra = comando.letra?.trim().toUpperCase() ?? null
      if (letra !== null && letra !== 'T' && letra !== 'F') {
        avisos.push({
          linha: i,
          de: comando.de,
          ate: comando.ate,
          tipo: 'terapia-letra-invalida',
          mensagem: 'Use terapia(T)/ para aberto ou terapia(F)/ para concluído',
        })
        return
      }
      primeiraLinha = comando.resto
      atual = {
        aberto: letra !== 'F',
        texto: '',
        linhaInicial: i,
        linhaFinal: i,
        fechado: false,
        colunas: { de: comando.de, ate: comando.ate },
        bloco: blocos.indexOf(blocoDaLinha(blocos, i)),
      }
      return
    }
    // Uma linha em branco termina o tópico (é a linha dos "dois Enters").
    if (atual && linha.trim() === '') terminar(i - 1, false)
  })
  terminar(linhas.length - 1, false)

  return topicos
}

/** Devolve o bloco onde está a linha (a última linha de comando que abriu bloco até ela). */
export function blocoDaLinha(blocos: Bloco[], linha: number): Bloco {
  let escolhido = blocos[0]
  for (const bloco of blocos) {
    if (bloco.linhaInicial <= linha) escolhido = bloco
  }
  return escolhido
}

function novoBloco(
  linhaInicial: number,
  hora: string | null,
  colunasHora: Colunas | null,
  abertoPorHumorDuplicado: boolean,
): Bloco {
  return { hora, humor: null, linhaInicial, linhaHumor: null, colunasHora, colunasHumor: null, abertoPorHumorDuplicado }
}
