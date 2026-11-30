import { describe, expect, it } from 'vitest'
import { dataCurta, textoComTopicoTrocado, topicosDeTodosOsDias, topicosDoDia } from './topicos.ts'

const HOJE = '2026-11-30'

describe('tópicos de todos os dias (card Tópicos de terapia)', () => {
  it('o mais novo em cima: o dia mais recente e, no mesmo dia, o que está mais embaixo no texto', () => {
    const itens = topicosDeTodosOsDias(
      [
        { data: '2026-11-28', texto: 'terapia(T)/ Antigo' },
        { data: '2026-11-29', texto: 'terapia(T)/ Manhã\n/terapia\nhora/15:00 terapia(F)/ Tarde' },
      ],
      HOJE,
    )
    expect(itens.map((i) => i.texto)).toEqual(['Tarde', 'Manhã', 'Antigo'])
    expect(itens.map((i) => i.aberto)).toEqual([false, true, true])
  })

  it('o texto do tópico fica numa linha só, sem o /terapia', () => {
    const [item] = topicosDoDia('2026-11-29', 'Acordei.\nterapia(T)/ Prazos\ndo trabalho\n/terapia\nDepois.', HOJE)
    expect(item).toEqual({ data: '2026-11-29', aberto: true, texto: 'Prazos do trabalho', linha: 1, inicioDoComando: 9 })
  })

  it('dia sem tópicos não entra na lista', () => {
    expect(topicosDeTodosOsDias([{ data: '2026-11-29', texto: 'Só texto.' }], HOJE)).toEqual([])
  })
})

describe('marcar e desmarcar pelo card', () => {
  it('T vira F e F vira T, no lugar do comando', () => {
    const texto = 'Acordei.\nhora/10:00 terapia(T)/ Prazos'
    const inicio = texto.indexOf('terapia')
    const marcado = textoComTopicoTrocado(texto, inicio)
    expect(marcado).toBe('Acordei.\nhora/10:00 terapia(F)/ Prazos')
    expect(textoComTopicoTrocado(marcado!, inicio)).toBe(texto)
  })

  it('se o comando saiu do lugar, não troca nada', () => {
    expect(textoComTopicoTrocado('Outro texto', 0)).toBeNull()
  })
})

describe('data na lista', () => {
  it('29/11/26', () => {
    expect(dataCurta('2026-11-29')).toBe('29/11/26')
  })
})
