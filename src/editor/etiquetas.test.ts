import { describe, expect, it } from 'vitest'
import { calcularTrechos, posicaoAoTocar, trocaDaLetraDaTerapia } from './etiquetas.ts'

const semCursor: { from: number; to: number }[] = []
const cursorEm = (pos: number) => [{ from: pos, to: pos }]

describe('etiquetas: o que vira etiqueta', () => {
  it('texto sem comandos não tem etiqueta', () => {
    expect(calcularTrechos('acordei cedo', semCursor)).toEqual([])
  })

  it('hora/ numa linha e humor/ na de baixo viram uma fileira só', () => {
    const texto = 'hora/08:30\nhumor/5\nO dia foi ótimo'
    expect(calcularTrechos(texto, semCursor)).toEqual([
      { tipo: 'etiqueta', de: 0, ate: 18, hora: '08:30', humor: 5, terapia: null, linhaInteira: true, fimHora: 10, fimHumor: 18, fimTerapia: null, inicioTerapia: null, lembrete: false, fimLembrete: null },
    ])
  })

  it('hora/ sem humor vira só a etiqueta de hora', () => {
    expect(calcularTrechos('hora/09:40', semCursor)).toEqual([
      { tipo: 'etiqueta', de: 0, ate: 10, hora: '09:40', humor: null, terapia: null, linhaInteira: true, fimHora: 10, fimHumor: null, fimTerapia: null, inicioTerapia: null, lembrete: false, fimLembrete: null },
    ])
  })

  it('humor/ sem hora (no bloco inicial) vira só a etiqueta de humor', () => {
    expect(calcularTrechos('humor/ 2', semCursor)).toEqual([
      { tipo: 'etiqueta', de: 0, ate: 8, hora: null, humor: 2, terapia: null, linhaInteira: true, fimHora: null, fimHumor: 8, fimTerapia: null, inicioTerapia: null, lembrete: false, fimLembrete: null },
    ])
  })

  it('comando seguido de texto na mesma linha: só o comando vira etiqueta', () => {
    expect(calcularTrechos('hora/14:32 fui almoçar', semCursor)).toEqual([
      { tipo: 'etiqueta', de: 0, ate: 10, hora: '14:32', humor: null, terapia: null, linhaInteira: false, fimHora: 10, fimHumor: null, fimTerapia: null, inicioTerapia: null, lembrete: false, fimLembrete: null },
    ])
  })

  it('hora/ e humor/ separados por uma linha de texto viram duas etiquetas', () => {
    const trechos = calcularTrechos('hora/10:15\nfui ao médico\nhumor/2', semCursor)
    expect(trechos.map((t) => t.tipo === 'etiqueta' && [t.hora, t.humor])).toEqual([
      ['10:15', null],
      [null, 2],
    ])
  })

  it('a hora aparece com o zero: hora/9:05 vira 09:05', () => {
    expect(calcularTrechos('hora/9:05', semCursor)).toEqual([expect.objectContaining({ hora: '09:05' })])
  })

  it('comando inválido não vira etiqueta', () => {
    expect(calcularTrechos('humor/7\nhora/25:00', semCursor)).toEqual([])
  })

  it('espaços antes do comando ficam de fora da etiqueta', () => {
    expect(calcularTrechos('  humor/4', semCursor)).toEqual([expect.objectContaining({ de: 2, ate: 9 })])
  })

  it('vários blocos, cada um com a sua fileira', () => {
    const texto = 'bom dia\nhora/08:30\nhumor/5\ncafé\nhora/09:40\nhumor/4\nressaca'
    const trechos = calcularTrechos(texto, semCursor)
    expect(trechos.map((t) => t.tipo === 'etiqueta' && [t.hora, t.humor])).toEqual([
      ['08:30', 5],
      ['09:40', 4],
    ])
  })
})

describe('etiquetas: vários comandos na mesma linha', () => {
  it('hora/14:30 humor/5 sozinhos na linha viram uma fileira só', () => {
    expect(calcularTrechos('hora/14:30 humor/5\nalmocei', semCursor)).toEqual([
      { tipo: 'etiqueta', de: 0, ate: 18, hora: '14:30', humor: 5, terapia: null, linhaInteira: true, fimHora: 10, fimHumor: 18, fimTerapia: null, inicioTerapia: null, lembrete: false, fimLembrete: null },
    ])
  })

  it('com texto depois, a fileira fica no começo da linha e o texto segue ao lado', () => {
    expect(calcularTrechos('hora/14:30 humor/5 almocei fora', semCursor)).toEqual([
      expect.objectContaining({ de: 0, ate: 18, hora: '14:30', humor: 5, linhaInteira: false }),
    ])
  })

  it('na ordem invertida, a fileira mostra a hora primeiro do mesmo jeito', () => {
    expect(calcularTrechos('humor/5 hora/14:30', semCursor)).toEqual([
      expect.objectContaining({ de: 0, ate: 18, hora: '14:30', humor: 5, fimHora: 18, fimHumor: 7 }),
    ])
  })

  it('um comando inválido no meio separa as etiquetas e continua visível como texto', () => {
    const trechos = calcularTrechos('hora/14:30 humor/7 humor/4', semCursor)
    expect(trechos.map((t) => [t.de, t.ate])).toEqual([
      [0, 10],
      [19, 26],
    ])
  })
})

describe('etiquetas: cursor em cima do comando', () => {
  const texto = 'hora/08:30\nhumor/5\nO dia' // a fileira vai de 0 a 18

  it('com o cursor dentro, o comando volta a ser texto, com destaque', () => {
    expect(calcularTrechos(texto, cursorEm(3))).toEqual([
      { tipo: 'ativo', de: 0, ate: 10 },
      { tipo: 'ativo', de: 11, ate: 18 },
    ])
  })

  it('com o cursor logo no fim do comando também (a pessoa está escrevendo nele)', () => {
    expect(calcularTrechos(texto, cursorEm(18))[0].tipo).toBe('ativo')
  })

  it('com o cursor na linha do texto, a etiqueta continua', () => {
    expect(calcularTrechos(texto, cursorEm(20))[0].tipo).toBe('etiqueta')
  })

  it('uma seleção que passa por cima do comando também mostra o texto', () => {
    expect(calcularTrechos(texto, [{ from: 15, to: 22 }])[0].tipo).toBe('ativo')
  })
})

describe('etiquetas: tocar põe o cursor no fim do comando', () => {
  const texto = 'café\nhora/08:30\nhumor/4\nO dia' // a fileira começa na posição 5

  it('tocar na hora põe o cursor logo depois da hora', () => {
    expect(posicaoAoTocar(texto, 5, 'hora')).toBe(15) // depois de "hora/08:30"
  })

  it('tocar no humor põe o cursor logo depois do número', () => {
    expect(posicaoAoTocar(texto, 5, 'humor')).toBe(23) // depois de "humor/4"
  })

  it('tocar no espaço entre as etiquetas põe o cursor no fim da fileira', () => {
    expect(posicaoAoTocar(texto, 5, null)).toBe(23)
  })

  it('posição que não é de etiqueta não muda nada', () => {
    expect(posicaoAoTocar(texto, 0, 'hora')).toBeNull()
  })
})

describe('terapia na tela (regras do PRODUTO.md)', () => {
  it('o terapia/ vira a etiqueta na fileira da hora e do humor, quando vem logo depois deles', () => {
    const [etiqueta] = calcularTrechos('hora/11:00 humor/1 terapia(T)/ Náusea', [])
    expect(etiqueta).toMatchObject({ tipo: 'etiqueta', hora: '11:00', humor: 1, terapia: true, de: 0, ate: 30 })
  })

  it('com a hora e o humor depois dele (ou em volta dele), fica tudo numa fileira só', () => {
    const [depois] = calcularTrechos('terapia(T)/ hora/10:00 humor/3 Assunto', [])
    expect(depois).toMatchObject({ tipo: 'etiqueta', hora: '10:00', humor: 3, terapia: true, de: 0, ate: 30 })
    const noMeio = calcularTrechos('hora/10:00 terapia(F)/ humor/3 Assunto', []).filter((t) => t.tipo === 'etiqueta')
    expect(noMeio).toEqual([expect.objectContaining({ hora: '10:00', humor: 3, terapia: false, de: 0, ate: 30 })])
  })

  it('sozinho no começo da linha, vira uma etiqueta à parte; F mostra o tópico como concluído', () => {
    const trechos = calcularTrechos('hora/11:00\nterapia(F)/ Náusea', [])
    expect(trechos).toContainEqual(expect.objectContaining({ tipo: 'etiqueta', hora: null, terapia: false, de: 11, ate: 22 }))
  })

  it('o /terapia vira uma linha; com o cursor em cima, volta a ser texto', () => {
    const texto = 'terapia(T)/ Prazos\nNota.\n/terapia\nDepois.'
    expect(calcularTrechos(texto, [])).toContainEqual({ tipo: 'fim-terapia', de: 25, ate: 33 })
    expect(calcularTrechos(texto, [{ from: 30, to: 30 }])).toContainEqual({ tipo: 'ativo', de: 25, ate: 33 })
  })

  it('o texto de um tópico concluído fica marcado para a cor secundária, sem a linha do /terapia', () => {
    const trechos = calcularTrechos('terapia(F)/ Prazos\nNota.\n/terapia\nDepois.', [])
    expect(trechos).toContainEqual(expect.objectContaining({ tipo: 'concluido', linhaDe: 0, linhaAte: 1 }))
    expect(calcularTrechos('terapia(T)/ Prazos\nNota.', []).some((t) => t.tipo === 'concluido')).toBe(false)
  })
})

describe('tocar no círculo da terapia', () => {
  it('T vira F e F vira T; sem letra, ganha (F)', () => {
    expect(trocaDaLetraDaTerapia('terapia(T)/ X', 0)).toEqual({ de: 7, ate: 10, inserir: '(F)' })
    expect(trocaDaLetraDaTerapia('hora/11:00 terapia(F)/ X', 11)).toEqual({ de: 18, ate: 21, inserir: '(T)' })
    expect(trocaDaLetraDaTerapia('Terapia(t)/ X', 0)).toEqual({ de: 7, ate: 10, inserir: '(F)' })
    expect(trocaDaLetraDaTerapia('terapia/ X', 0)).toEqual({ de: 7, ate: 7, inserir: '(F)' })
  })
})

describe('lembrete na tela (regras do PRODUTO.md)', () => {
  it('o lembrete/ vira a etiqueta "lembrete", na fileira com a hora do lembrete', () => {
    const [etiqueta] = calcularTrechos('hora/11:00 lembrete/ Médico', [])
    expect(etiqueta).toMatchObject({ tipo: 'etiqueta', hora: '11:00', humor: null, lembrete: true, de: 0, ate: 20 })
    expect(etiqueta).toMatchObject({ linhaInteira: false, fimHora: 10, fimLembrete: 20 })
  })

  it('sem hora, só a etiqueta de lembrete', () => {
    const [etiqueta] = calcularTrechos('lembrete/\nMédico', [])
    expect(etiqueta).toMatchObject({ tipo: 'etiqueta', hora: null, lembrete: true, linhaInteira: true })
  })

  it('o /lembrete vira uma linha; com o cursor em cima, volta a ser texto', () => {
    const texto = 'lembrete/ Médico\n/lembrete\nDepois.'
    expect(calcularTrechos(texto, [])).toContainEqual({ tipo: 'fim-lembrete', de: 17, ate: 26 })
    expect(calcularTrechos(texto, [{ from: 20, to: 20 }])).toContainEqual({ tipo: 'ativo', de: 17, ate: 26 })
  })

  it('tocar na etiqueta põe o cursor logo depois do lembrete/', () => {
    expect(posicaoAoTocar('hora/11:00 lembrete/ Médico', 0, 'lembrete')).toBe(20)
    expect(posicaoAoTocar('hora/11:00 lembrete/ Médico', 0, 'hora')).toBe(10)
  })
})
