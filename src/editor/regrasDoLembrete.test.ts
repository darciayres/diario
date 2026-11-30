import { describe, expect, it } from 'vitest'
import { aplicarMudancas } from './arrumarHumor.ts'
import { levarParaOTopico } from './levarParaOTopico.ts'
import { levarLembreteParaOTopo } from './regrasDoLembrete.ts'

/** O texto depois de levar para o topo o lembrete da linha `linha`, ou null se nada muda. */
function noTopo(texto: string, linha: number) {
  const mudancas = levarLembreteParaOTopo(texto, linha)
  return mudancas ? aplicarMudancas(texto, mudancas) : null
}

describe('lembrete no topo (regra do PRODUTO.md)', () => {
  it('um lembrete escrito no meio do texto vai inteiro para o começo', () => {
    expect(noTopo('Acordei.\nlembrete/ Médico\nlevar exames\n/lembrete\nDepois.', 1)).toBe(
      'lembrete/ Médico\nlevar exames\n/lembrete\nAcordei.\nDepois.',
    )
  })

  it('com a hora do lembrete junto', () => {
    expect(noTopo('Acordei.\nhora/11:00 lembrete/ Médico\n/lembrete', 2)).toBe('hora/11:00 lembrete/ Médico\n/lembrete\nAcordei.')
  })

  it('vários lembretes ficam no topo na ordem em que foram escritos', () => {
    expect(noTopo('lembrete/ A\n/lembrete\nTexto.\nlembrete/ B\n/lembrete', 3)).toBe(
      'lembrete/ A\n/lembrete\nlembrete/ B\n/lembrete\nTexto.',
    )
  })

  it('sem /lembrete, ganha o fechamento ao ir para o topo', () => {
    expect(noTopo('Acordei.\nlembrete/ Médico', 1)).toBe('lembrete/ Médico\n/lembrete\nAcordei.')
  })

  it('já no topo, nada muda', () => {
    expect(noTopo('lembrete/ Médico\n/lembrete\nAcordei.', 0)).toBeNull()
    expect(noTopo('lembrete/ A\n/lembrete\nlembrete/ B\n/lembrete\nTexto.', 2)).toBeNull()
    expect(noTopo('lembrete/ Médico', 0)).toBeNull()
  })

  it('fora de um lembrete, nada muda', () => {
    expect(noTopo('Acordei.\nDepois.', 1)).toBeNull()
  })
})

describe('hora digitada dentro do lembrete', () => {
  const opcoes = { horaAtual: '15:10', hoje: true, diaFuturo: false }
  const depois = (texto: string, linha: number) => {
    const m = levarParaOTopico(texto, linha, opcoes)
    return m ? aplicarMudancas(texto, m) : null
  }

  it('vai para antes do lembrete/; o humor/ fica como texto', () => {
    expect(depois('lembrete/ Médico hora/11:00', 0)).toBe('hora/11:00 lembrete/ Médico')
    expect(depois('lembrete/ Médico humor/3', 0)).toBeNull()
    expect(depois('lembrete/ Médico\nàs hora/09:30\n/lembrete', 1)).toBe('hora/09:30 lembrete/ Médico\nàs\n/lembrete')
  })
})
