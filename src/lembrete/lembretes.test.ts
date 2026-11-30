import { describe, expect, it } from 'vitest'
import { parse } from '../parser/index.ts'
import { textoComLembreteNovo } from './lembretes.ts'

describe('lembrete novo pelo pop-up (regra do PRODUTO.md)', () => {
  it('no topo do dia, com a hora, o título, a nota e o /lembrete', () => {
    expect(textoComLembreteNovo('Acordei.', 'Médico', 'levar os exames', '12:00')).toBe(
      'hora/12:00 lembrete/ Médico\nlevar os exames\n/lembrete\nAcordei.',
    )
  })

  it('sem hora, o hora/ não entra; sem nota, só o título; num dia vazio, só o lembrete', () => {
    expect(textoComLembreteNovo('', 'Médico', '', null)).toBe('lembrete/ Médico\n/lembrete')
  })

  it('depois dos lembretes que já estão no topo', () => {
    expect(textoComLembreteNovo('lembrete/ A\n/lembrete\nTexto.', 'B', '', null)).toBe(
      'lembrete/ A\n/lembrete\nlembrete/ B\n/lembrete\nTexto.',
    )
  })

  it('linhas em branco da nota saem; título vazio não salva', () => {
    expect(textoComLembreteNovo('', 'Médico', 'um\n\ndois', null)).toBe('lembrete/ Médico\num\ndois\n/lembrete')
    expect(textoComLembreteNovo('Oi.', '   ', 'nota', null)).toBeNull()
  })

  it('o lembrete escrito é lido como lembrete, com a hora dele', () => {
    const texto = textoComLembreteNovo('hora/08:00 humor/4\nOi.', 'Médico', 'exames', '12:00')!
    const dia = parse(texto)
    expect(dia.lembretes[0]).toMatchObject({ hora: '12:00', texto: 'Médico\nexames', fechado: true })
    expect(dia.blocos.map((b) => b.hora)).toEqual([null, '08:00'])
  })
})
