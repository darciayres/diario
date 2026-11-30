import { describe, expect, it } from 'vitest'
import { aplicarMudancas } from './arrumarHumor.ts'
import { levarParaOTopico } from './levarParaOTopico.ts'

const passado = { horaAtual: '15:10', hoje: false, diaFuturo: false }
const hoje = { ...passado, hoje: true }
const futuro = { ...passado, diaFuturo: true }

/** O texto depois da regra, com a pessoa tendo digitado na linha `linha`. */
function depois(texto: string, linha: number, opcoes = passado) {
  const mudancas = levarParaOTopico(texto, linha, opcoes)
  return mudancas ? aplicarMudancas(texto, mudancas) : null
}

describe('hora e humor dentro do tópico (regra do PRODUTO.md)', () => {
  it('na linha do terapia/: vão para antes dele, na ordem hora e humor', () => {
    expect(depois('terapia(T)/ falar da minha alimentação hora/14:30 humor/3', 0)).toBe(
      'hora/14:30 humor/3 terapia(T)/ falar da minha alimentação',
    )
    expect(depois('terapia(T)/ falar humor/3 da comida hora/14:30', 0)).toBe('hora/14:30 humor/3 terapia(T)/ falar da comida')
  })

  it('nas linhas de baixo do tópico também; uma linha que fica vazia some', () => {
    expect(depois('Manhã.\nterapia(T)/ falar\nhumor/2\n/terapia', 2)).toBe('Manhã.\nhumor/2 terapia(T)/ falar\n/terapia')
    expect(depois('terapia(T)/ falar\nda comida hora/09:15\n/terapia', 1)).toBe('hora/09:15 terapia(T)/ falar\nda comida\n/terapia')
  })

  it('valor errado fica onde está', () => {
    expect(depois('terapia(T)/ falar humor/7', 0)).toBeNull()
    expect(depois('terapia(T)/ falar hora/25:00', 0)).toBeNull()
    expect(depois('terapia(T)/ falar humor/', 0)).toBeNull()
  })

  it('se a linha do terapia/ já tem hora (ou humor), o novo fica como texto', () => {
    expect(depois('hora/10:00 terapia(T)/ falar hora/14:30', 0)).toBeNull()
    expect(depois('hora/10:00 terapia(T)/ falar hora/14:30 humor/4', 0)).toBe('hora/10:00 humor/4 terapia(T)/ falar hora/14:30')
  })

  it('fora de um tópico, ou depois do /terapia, nada muda', () => {
    expect(depois('Almocei humor/3', 0)).toBeNull()
    expect(depois('terapia(T)/ falar\n/terapia\nDepois humor/3', 2)).toBeNull()
  })

  it('no dia de hoje, um humor sem hora ganha a hora atual', () => {
    expect(depois('terapia(T)/ falar humor/3', 0, hoje)).toBe('hora/15:10 humor/3 terapia(T)/ falar')
  })

  it('num dia futuro, o humor/ não é levado; a hora é', () => {
    expect(depois('terapia(T)/ falar humor/3', 0, futuro)).toBeNull()
    expect(depois('terapia(T)/ falar hora/14:30', 0, futuro)).toBe('hora/14:30 terapia(T)/ falar')
  })
})
