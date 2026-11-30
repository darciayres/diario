import { describe, expect, it } from 'vitest'
import { enterFechaOTopico, fechamentoAntigoDepois, fechamentoDoEnter, ondeCompletarALetra } from './regrasDaTerapia.ts'

/** Lê um texto com | marcando o cursor. */
const ler = (marcado: string) => [marcado.replace('|', ''), marcado.indexOf('|')] as const

describe('terapia/ digitado vira terapia(T)/', () => {
  it('com o cursor logo depois da barra de um terapia/ sem letra: o (T) entra antes da barra', () => {
    expect(ondeCompletarALetra(...ler('terapia/|'))).toBe(7)
    expect(ondeCompletarALetra(...ler('hora/14:30 humor/2 terapia/|'))).toBe(26)
  })

  it('já com letra, no meio de uma frase ou com o cursor em outro lugar: nada muda', () => {
    expect(ondeCompletarALetra(...ler('terapia(T)/|'))).toBeNull()
    expect(ondeCompletarALetra(...ler('quero ir na terapia/|'))).toBeNull()
    expect(ondeCompletarALetra(...ler('|terapia/'))).toBeNull()
  })
})

describe('dois Enters seguidos fecham o tópico', () => {
  it('Enter numa linha vazia logo depois de um tópico aberto fecha o tópico', () => {
    expect(enterFechaOTopico(...ler('terapia(T)/ Prazos\nNota.\n|'))).toBe(true)
  })

  it('Enter numa linha com texto, fora de tópico ou com o tópico já fechado: Enter comum', () => {
    expect(enterFechaOTopico(...ler('terapia(T)/ Prazos\nNota.|'))).toBe(false)
    expect(enterFechaOTopico(...ler('Acordei.\n|'))).toBe(false)
    expect(enterFechaOTopico(...ler('terapia(T)/ Prazos\n/terapia\n|'))).toBe(false)
  })
})

describe('dois Enters dentro de um lembrete aberto', () => {
  it('a linha vazia vira o /lembrete', () => {
    expect(fechamentoDoEnter('lembrete/ Médico\nlevar exames\n', 30)).toBe('/lembrete')
    expect(fechamentoDoEnter('terapia(T)/ Prazos\n', 19)).toBe('/terapia')
    expect(fechamentoDoEnter('lembrete/ Médico\n/lembrete\n', 27)).toBeNull()
  })
})

describe('fechamento antigo que ficaria solto', () => {
  it('logo abaixo da linha vazia, ou depois de mais linhas do tópico', () => {
    const texto = 'terapia(T)/ Prazos\n\n/terapia\nDepois.'
    expect(fechamentoAntigoDepois(texto, 1, '/terapia')).toEqual({ de: 20, ate: 29 })
    expect(fechamentoAntigoDepois('lembrete/ A\n\nmais\n/lembrete', 1, '/lembrete')).toEqual({ de: 17, ate: 27 })
  })

  it('não mexe no fechamento de outro tópico, nem depois de uma linha em branco', () => {
    expect(fechamentoAntigoDepois('terapia(T)/ A\n\nterapia(T)/ B\n/terapia', 1, '/terapia')).toBeNull()
    expect(fechamentoAntigoDepois('terapia(T)/ A\n\nDepois.\n\n/terapia', 1, '/terapia')).toBeNull()
  })
})
