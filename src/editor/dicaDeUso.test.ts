import { describe, expect, it } from 'vitest'
import { dicaNoCursor } from './dicaDeUso.ts'

/** Lê um texto com | marcando o cursor e devolve a dica. */
const dica = (marcado: string, diaFuturo = false) =>
  dicaNoCursor(marcado.replace('|', ''), marcado.indexOf('|'), diaFuturo)?.texto ?? null

describe('dica de uso dos comandos ainda vazios (regra do PRODUTO.md)', () => {
  it('humor/ vazio, com o cursor logo depois: seu humor de 1 a 5', () => {
    expect(dica('humor/|')).toBe(' seu humor de 1 a 5')
    expect(dica('humor/ |')).toBe('seu humor de 1 a 5')
  })

  it('hora/ vazio: a hora, como 14:30', () => {
    expect(dica('hora/|')).toBe(' a hora, como 14:30')
  })

  it('vale também logo depois de outro comando e em qualquer linha', () => {
    expect(dica('hora/14:30 humor/|')).toBe(' seu humor de 1 a 5')
    expect(dica('Acordei.\nHumor/|')).toBe(' seu humor de 1 a 5')
  })

  it('some assim que a pessoa escreve o valor', () => {
    expect(dica('humor/4|')).toBeNull()
    expect(dica('hora/14|')).toBeNull()
  })

  it('só com o cursor logo depois do comando', () => {
    expect(dica('|humor/')).toBeNull()
    expect(dica('humor/\nOutra linha|')).toBeNull()
  })

  it('no meio de uma frase não é comando, então não tem dica', () => {
    expect(dica('meu humor/|')).toBeNull()
  })

  it('num dia futuro, humor/ não ganha dica (lá ele é erro); hora/ ganha', () => {
    expect(dica('humor/|', true)).toBeNull()
    expect(dica('hora/|', true)).toBe(' a hora, como 14:30')
  })
})

describe('dica de uso do lembrete/', () => {
  it('com o cursor logo depois de um lembrete/ ainda sem texto: o que lembrar (também num dia futuro)', () => {
    expect(dica('lembrete/|')).toBe(' o que lembrar')
    expect(dica('hora/11:00 lembrete/|', true)).toBe(' o que lembrar')
    expect(dica('lembrete/ Médico|')).toBeNull()
  })
})

describe('dica de uso do terapia/', () => {
  it('com o cursor logo depois de um terapia(T)/ ainda sem texto: o assunto para a terapia', () => {
    expect(dica('terapia(T)/|')).toBe(' o assunto para a terapia')
    expect(dica('hora/14:30 terapia(T)/|')).toBe(' o assunto para a terapia')
  })

  it('some quando já há texto depois', () => {
    expect(dica('terapia(T)/ Prazos|')).toBeNull()
  })
})
