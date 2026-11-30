import { describe, expect, it } from 'vitest'
import { dataCurta, textoComTopicoNovo, textoComTopicoTrocado, topicosDeTodosOsDias, topicosDoDia } from './topicos.ts'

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

describe('tópico novo pelo pop-up', () => {
  it('no fim do texto de hoje, com a hora atual, numa fileira só, e o /terapia embaixo', () => {
    expect(textoComTopicoNovo('Acordei.', 'Me senti mal na reunião', 1, '14:32')).toBe(
      'Acordei.\nhora/14:32 humor/1 terapia(T)/ Me senti mal na reunião\n/terapia',
    )
  })

  it('sem humor, o humor/ não entra; num dia vazio, o momento é o texto todo', () => {
    expect(textoComTopicoNovo('', 'Prazos', null, '09:05')).toBe('hora/09:05 terapia(T)/ Prazos\n/terapia')
  })

  it('várias linhas: as em branco saem (elas fechariam o tópico)', () => {
    expect(textoComTopicoNovo('Oi.\n\n', 'Prazos\n\ndo trabalho  ', null, '09:05')).toBe(
      'Oi.\nhora/09:05 terapia(T)/ Prazos\ndo trabalho\n/terapia',
    )
  })

  it('texto vazio não salva', () => {
    expect(textoComTopicoNovo('Oi.', '   \n ', 3, '09:05')).toBeNull()
  })

  it('o tópico novo é lido como um tópico aberto, com a hora e o humor do momento', () => {
    const texto = textoComTopicoNovo('Acordei.', 'Prazos', 2, '14:32')!
    expect(topicosDoDia('2026-11-30', texto, HOJE)).toEqual([
      expect.objectContaining({ aberto: true, texto: 'Prazos', linha: 1 }),
    ])
  })
})

describe('data na lista', () => {
  it('29/11/26', () => {
    expect(dataCurta('2026-11-29')).toBe('29/11/26')
  })
})
