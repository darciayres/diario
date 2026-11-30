import { describe, expect, it } from 'vitest'
import { blocoDaLinha, parse } from './index.ts'

describe('parse: blocos', () => {
  it('o dia sempre começa com um bloco sem horário, mesmo vazio', () => {
    const { blocos, avisos } = parse('')
    expect(blocos).toHaveLength(1)
    expect(blocos[0].hora).toBeNull()
    expect(blocos[0].humor).toBeNull()
    expect(avisos).toEqual([])
  })

  it('texto comum fica no bloco sem horário', () => {
    const { blocos } = parse('acordei cedo\nfiz café')
    expect(blocos).toHaveLength(1)
    expect(blocos[0].hora).toBeNull()
  })

  it('hora/ abre um bloco com horário', () => {
    const { blocos } = parse('bom dia\nhora/14:32 fui almoçar')
    expect(blocos).toHaveLength(2)
    expect(blocos[0].hora).toBeNull()
    expect(blocos[1].hora).toBe('14:32')
    expect(blocos[1].linhaInicial).toBe(1)
  })

  it('completa o zero da hora: hora/9:05 vira 09:05', () => {
    expect(parse('hora/9:05').blocos[1].hora).toBe('09:05')
  })

  it('só hora/ abre bloco com horário: humor/ sozinho não abre', () => {
    const { blocos } = parse('humor/3')
    expect(blocos).toHaveLength(1)
    expect(blocos[0].hora).toBeNull()
  })

  it('aceita o comando com letra maiúscula (teclado do celular)', () => {
    const { blocos } = parse('Hora/10:00\nHumor/2')
    expect(blocos[1].hora).toBe('10:00')
    expect(blocos[1].humor).toBe(2)
  })
})

describe('parse: humor', () => {
  it.each([1, 2, 3, 4, 5])('humor/%i vale', (n) => {
    expect(parse(`humor/${n}`).blocos[0].humor).toBe(n)
  })

  it('humor/1 e humor/ 1 valem ambos', () => {
    expect(parse('humor/1').blocos[0].humor).toBe(1)
    expect(parse('humor/ 1').blocos[0].humor).toBe(1)
  })

  it('hora/14:32 seguido de humor/4 é um bloco só', () => {
    const { blocos, avisos } = parse('hora/14:32\nhumor/4')
    expect(blocos).toHaveLength(2) // o bloco inicial (vazio) e o das 14:32
    expect(blocos[1].hora).toBe('14:32')
    expect(blocos[1].humor).toBe(4)
    expect(blocos[1].linhaHumor).toBe(1)
    expect(avisos).toEqual([])
  })

  it('cada bloco tem no máximo um humor: hora/ entre dois humores gera dois blocos', () => {
    const { blocos, avisos } = parse('hora/14:32\nhumor/4\n\nhora/16:05\nhumor/3')
    expect(blocos.map((b) => [b.hora, b.humor])).toEqual([
      [null, null],
      ['14:32', 4],
      ['16:05', 3],
    ])
    expect(avisos).toEqual([])
  })
})

describe('parse: dois humor/ no mesmo bloco sem hora/', () => {
  it('o segundo abre um momento novo, sem hora, e não ganha aviso', () => {
    const { blocos, avisos } = parse('hora/14:32\nhumor/4\nhumor/3')
    expect(blocos).toHaveLength(3)
    expect(blocos[1]).toMatchObject({ hora: '14:32', humor: 4 })
    expect(blocos[2]).toMatchObject({ hora: null, humor: 3, abertoPorHumorDuplicado: true, linhaInicial: 2 })
    expect(avisos).toEqual([])
  })

  it('funciona também no bloco inicial sem horário', () => {
    const { blocos, avisos } = parse('humor/2\nhumor/5')
    expect(blocos.map((b) => b.humor)).toEqual([2, 5])
    expect(avisos).toEqual([])
  })
})

describe('parse: comandos inválidos', () => {
  it.each(['humor/7', 'humor/abc', 'humor/0', 'humor/12', 'humor/'])('%s vira texto comum, com aviso', (linha) => {
    const { blocos, avisos } = parse(linha)
    expect(blocos[0].humor).toBeNull()
    expect(avisos).toEqual([expect.objectContaining({ linha: 0, tipo: 'humor-invalido' })])
  })

  it.each(['hora/25:00', 'hora/12:60', 'hora/abc', 'hora/'])('%s vira texto comum, com aviso', (linha) => {
    const { blocos, avisos } = parse(linha)
    expect(blocos).toHaveLength(1)
    expect(avisos).toEqual([expect.objectContaining({ linha: 0, tipo: 'hora-invalida' })])
  })

  it('humor inválido não conta como humor do bloco', () => {
    const { blocos, avisos } = parse('humor/7\nhumor/3')
    expect(blocos).toHaveLength(1)
    expect(blocos[0].humor).toBe(3)
    expect(avisos).toHaveLength(1)
  })

  it('a palavra humor no meio de uma frase não é comando', () => {
    const { blocos, avisos } = parse('meu humor/hoje foi bom')
    expect(blocos[0].humor).toBeNull()
    expect(avisos).toEqual([])
  })
})

describe('parse: vários comandos na mesma linha', () => {
  it('hora/14:30 humor/5 vale como os dois comandos, num bloco só', () => {
    const { blocos, avisos } = parse('hora/14:30 humor/5')
    expect(blocos).toHaveLength(2)
    expect(blocos[1]).toMatchObject({ hora: '14:30', humor: 5, linhaInicial: 0, linhaHumor: 0 })
    expect(avisos).toEqual([])
  })

  it('o texto depois dos comandos é texto comum', () => {
    const { blocos, avisos } = parse('hora/14:30 humor/5 almocei fora')
    expect(blocos[1]).toMatchObject({ hora: '14:30', humor: 5 })
    expect(avisos).toEqual([])
  })

  it('a ordem não importa: humor/5 hora/14:30 é o mesmo bloco', () => {
    const { blocos } = parse('acordei\nhumor/5 hora/14:30')
    expect(blocos.map((b) => [b.hora, b.humor])).toEqual([
      [null, null],
      ['14:30', 5],
    ])
  })

  it('comando no meio de uma frase continua sendo texto', () => {
    const { blocos, avisos } = parse('hora/14:30 almocei e humor/5')
    expect(blocos[1]).toMatchObject({ hora: '14:30', humor: null })
    expect(avisos).toEqual([])
  })

  it('guarda a posição de cada comando dentro da linha', () => {
    const { blocos } = parse('  hora/14:30  humor/5 texto')
    expect(blocos[1].colunasHora).toEqual({ de: 2, ate: 12 })
    expect(blocos[1].colunasHumor).toEqual({ de: 14, ate: 21 })
  })

  it('só vale um hora/ por linha: o segundo ganha aviso', () => {
    const { blocos, avisos } = parse('hora/14:30 hora/15:00')
    expect(blocos.map((b) => b.hora)).toEqual([null, '14:30'])
    expect(avisos).toEqual([expect.objectContaining({ linha: 0, tipo: 'hora-repetida', de: 11, ate: 21 })])
  })

  it('um hora/ vazio não engole o humor/ que vem depois', () => {
    const { blocos, avisos } = parse('hora/ humor/4')
    expect(blocos[0].humor).toBe(4)
    expect(avisos).toEqual([expect.objectContaining({ tipo: 'hora-invalida', de: 0, ate: 5 })])
  })

  it('comando inválido no meio da fileira ganha aviso, e os outros valem', () => {
    const { blocos, avisos } = parse('hora/14:30 humor/7')
    expect(blocos[1]).toMatchObject({ hora: '14:30', humor: null })
    expect(avisos).toEqual([expect.objectContaining({ tipo: 'humor-invalido', de: 11, ate: 18 })])
  })

  it('dois humores na mesma linha: o segundo abre um momento novo, sem aviso', () => {
    const { blocos, avisos } = parse('humor/2 humor/5')
    expect(blocos.map((b) => b.humor)).toEqual([2, 5])
    expect(avisos).toEqual([])
  })
})

describe('parse: dia futuro', () => {
  it('humor/ é sempre erro e não conta como humor', () => {
    const { blocos, avisos } = parse('hora/09:00\nhumor/4', { diaFuturo: true })
    expect(blocos.map((b) => b.humor)).toEqual([null, null])
    expect(avisos).toEqual([expect.objectContaining({ linha: 1, tipo: 'humor-no-futuro' })])
  })

  it('até um humor inválido vira o aviso de dia futuro', () => {
    const { avisos } = parse('humor/7', { diaFuturo: true })
    expect(avisos).toEqual([expect.objectContaining({ tipo: 'humor-no-futuro' })])
  })

  it('dois humor/ no mesmo bloco não abrem bloco novo', () => {
    const { blocos, avisos } = parse('humor/2\nhumor/5', { diaFuturo: true })
    expect(blocos).toHaveLength(1)
    expect(avisos.map((a) => a.tipo)).toEqual(['humor-no-futuro', 'humor-no-futuro'])
  })

  it('hora/ continua valendo', () => {
    const { blocos, avisos } = parse('reunião\nhora/15:00 dentista', { diaFuturo: true })
    expect(blocos[1].hora).toBe('15:00')
    expect(avisos).toEqual([])
  })

  it('sem a opção, o dia é tratado como hoje ou passado: humor/ vale', () => {
    expect(parse('humor/4').blocos[0].humor).toBe(4)
    expect(parse('humor/4', { diaFuturo: false }).blocos[0].humor).toBe(4)
  })
})

describe('blocoDaLinha', () => {
  const { blocos } = parse('oi\nhora/14:32\nhumor/4\ntexto\nhora/16:05')

  it('linhas antes do primeiro hora/ estão no bloco sem horário', () => {
    expect(blocoDaLinha(blocos, 0).hora).toBeNull()
  })

  it('a própria linha hora/ pertence ao bloco que ela abre', () => {
    expect(blocoDaLinha(blocos, 1).hora).toBe('14:32')
  })

  it('linhas seguintes pertencem ao último bloco aberto', () => {
    expect(blocoDaLinha(blocos, 3).hora).toBe('14:32')
    expect(blocoDaLinha(blocos, 4).hora).toBe('16:05')
  })

  it('hora/ na primeira linha: o bloco dessa linha é o com horário', () => {
    expect(blocoDaLinha(parse('hora/08:00\nx').blocos, 0).hora).toBe('08:00')
  })
})

describe('parse: terapia (regras do PRODUTO.md)', () => {
  const topicos = (texto: string) => parse(texto).topicos

  it('terapia(T)/ abre um tópico; o texto vai do comando até o fechamento, sem o /terapia', () => {
    expect(topicos('terapia(T)/ Prazos da faculdade\nQuero falar sobre prazos.\n/terapia')).toEqual([
      expect.objectContaining({ aberto: true, texto: 'Prazos da faculdade\nQuero falar sobre prazos.', linhaInicial: 0, linhaFinal: 2, fechado: true }),
    ])
  })

  it('o /terapia sozinho no começo de uma linha fecha o tópico', () => {
    const [t] = topicos('terapia(T)/ Prazos\nNota.\n/terapia\nDepois do tópico.')
    expect(t).toMatchObject({ linhaFinal: 2, fechado: true })
  })

  it('/terapia no meio ou no fim de uma linha com texto não fecha (é texto comum)', () => {
    const [t] = topicos('terapia(T)/ Prazos\nNota /terapia\nAinda no tópico.')
    expect(t).toMatchObject({ linhaFinal: 2, fechado: false })
  })

  it('sem /terapia, o tópico vai até a próxima linha em branco', () => {
    const [t] = topicos('terapia(T)/ Prazos\nNota.\n\nOutro assunto.')
    expect(t).toMatchObject({ linhaInicial: 0, linhaFinal: 1, fechado: false })
  })

  it('sem /terapia nem linha em branco, o tópico vai até o fim do texto', () => {
    const [t] = topicos('Acordei.\nterapia(T)/ Prazos\nNota.\nMais nota.')
    expect(t).toMatchObject({ linhaInicial: 1, linhaFinal: 3, fechado: false })
  })

  it('um terapia/ novo, com outro ainda aberto, fecha o anterior e abre outro', () => {
    expect(topicos('terapia(T)/ Prazos\nNota.\nterapia(T)/ Família\nOutra nota.')).toEqual([
      expect.objectContaining({ texto: 'Prazos\nNota.', linhaInicial: 0, linhaFinal: 1 }),
      expect.objectContaining({ texto: 'Família\nOutra nota.', linhaInicial: 2, linhaFinal: 3 }),
    ])
  })

  it('o tópico pertence ao momento da linha onde começa, com a hora e o humor dele', () => {
    const dia = parse('Acordei.\nhora/14:30 humor/2\nReunião difícil.\nterapia(T)/ Prazos\nNota.\n/terapia\nhora/18:00 humor/4')
    const [t] = dia.topicos
    expect(dia.blocos[t.bloco]).toMatchObject({ hora: '14:30', humor: 2 })
  })

  it('pode vir na mesma linha, logo depois da hora e do humor', () => {
    const dia = parse('hora/14:32 humor/1 terapia(T)/ Ansiedade')
    expect(dia.topicos).toEqual([expect.objectContaining({ texto: 'Ansiedade', colunas: { de: 19, ate: 30 } })])
    expect(dia.blocos[dia.topicos[0].bloco]).toMatchObject({ hora: '14:32', humor: 1 })
  })

  it('terapia/ sem letra vale como tópico aberto', () => {
    expect(topicos('terapia/ Prazos')).toEqual([expect.objectContaining({ aberto: true, texto: 'Prazos' })])
  })

  it('terapia(F)/ é um tópico concluído', () => {
    expect(topicos('terapia(F)/ Prazos\nNota.\n/terapia')).toEqual([expect.objectContaining({ aberto: false })])
  })

  it('letra que não é T nem F é erro: ganha aviso e não abre tópico', () => {
    const dia = parse('terapia(X)/ Prazos\nNota.')
    expect(dia.topicos).toEqual([])
    expect(dia.avisos).toEqual([
      expect.objectContaining({
        tipo: 'terapia-letra-invalida',
        linha: 0,
        de: 0,
        ate: 11,
        mensagem: 'Use terapia(T)/ para aberto ou terapia(F)/ para concluído',
      }),
    ])
  })

  it('maiúsculas e minúsculas valem igual', () => {
    const [t] = topicos('Terapia(t)/ Prazos\nNota.\n/TERAPIA')
    expect(t).toMatchObject({ aberto: true, fechado: true })
    expect(topicos('TERAPIA(f)/ X')).toEqual([expect.objectContaining({ aberto: false })])
  })

  it('no meio de uma frase, terapia/ é texto comum', () => {
    expect(topicos('quero falar na terapia/ sobre isso')).toEqual([])
  })

  it('/terapia sem tópico aberto é texto comum', () => {
    expect(topicos('Acordei.\n/terapia')).toEqual([])
    expect(parse('Acordei.\n/terapia').avisos).toEqual([])
  })

  it('o texto pode começar na linha de baixo', () => {
    expect(topicos('terapia(T)/\nNota.')).toEqual([expect.objectContaining({ texto: 'Nota.', linhaFinal: 1 })])
  })

  it('não muda os blocos nem os humores do dia', () => {
    const texto = 'hora/14:30 humor/2\nterapia(T)/ Prazos\nhumor/4\n/terapia'
    expect(parse(texto).blocos.map((b) => [b.hora, b.humor])).toEqual([
      [null, null],
      ['14:30', 2],
      [null, 4],
    ])
  })
})

describe('parse: terapia/ junto da hora e do humor, em qualquer ordem', () => {
  it('terapia(T)/ hora/ humor/: os três valem, e o tópico é do momento que a hora abre', () => {
    const dia = parse('Manhã.\nterapia(T)/ hora/10:00 humor/3 Assunto')
    expect(dia.blocos).toHaveLength(2)
    expect(dia.blocos[1]).toMatchObject({ hora: '10:00', humor: 3, linhaInicial: 1 })
    expect(dia.topicos).toHaveLength(1)
    expect(dia.topicos[0]).toMatchObject({ aberto: true, texto: 'Assunto', bloco: 1, colunas: { de: 0, ate: 11 } })
    expect(dia.avisos).toEqual([])
  })

  it('terapia/ entre a hora e o humor também vale', () => {
    const dia = parse('hora/10:00 terapia(F)/ humor/2 Assunto')
    expect(dia.blocos[1]).toMatchObject({ hora: '10:00', humor: 2 })
    expect(dia.topicos[0]).toMatchObject({ aberto: false, texto: 'Assunto', colunas: { de: 11, ate: 22 } })
  })

  it('um hora/ vazio antes do terapia/ não engole o terapia/', () => {
    const dia = parse('hora/ terapia(T)/ Assunto')
    expect(dia.topicos[0]).toMatchObject({ texto: 'Assunto' })
    expect(dia.avisos.map((a) => a.tipo)).toEqual(['hora-invalida'])
  })

  it('depois do texto, hora/ e humor/ continuam sendo texto comum', () => {
    const dia = parse('terapia(T)/ Assunto hora/10:00')
    expect(dia.blocos).toHaveLength(1)
    expect(dia.topicos[0].texto).toBe('Assunto hora/10:00')
  })

  it('só vale um terapia/ por linha', () => {
    const dia = parse('terapia(T)/ terapia(F)/ Assunto')
    expect(dia.topicos).toHaveLength(1)
    expect(dia.topicos[0]).toMatchObject({ aberto: true, texto: 'terapia(F)/ Assunto' })
  })
})

describe('parse: lembrete (regras do PRODUTO.md)', () => {
  it('lembrete/ com o texto até o /lembrete; vale em qualquer dia', () => {
    const texto = 'lembrete/ Médico\nlevar os exames\n/lembrete\nDepois.'
    for (const diaFuturo of [false, true]) {
      const dia = parse(texto, { diaFuturo })
      expect(dia.lembretes).toEqual([
        {
          texto: 'Médico\nlevar os exames',
          hora: null,
          linhaInicial: 0,
          linhaFinal: 2,
          fechado: true,
          colunas: { de: 0, ate: 9 },
          colunasHora: null,
        },
      ])
    }
  })

  it('sem /lembrete, vai até a linha em branco, até um lembrete/ ou terapia/ novo, ou até o fim', () => {
    expect(parse('lembrete/ A\nmais\n\nDepois.').lembretes[0]).toMatchObject({ texto: 'A\nmais', linhaFinal: 1, fechado: false })
    expect(parse('lembrete/ A\nlembrete/ B').lembretes.map((l) => l.texto)).toEqual(['A', 'B'])
    const comTerapia = parse('lembrete/ A\nterapia(T)/ Prazos')
    expect(comTerapia.lembretes[0]).toMatchObject({ texto: 'A', linhaFinal: 0 })
    expect(comTerapia.topicos[0]).toMatchObject({ texto: 'Prazos' })
    expect(parse('lembrete/ A\nmais').lembretes[0]).toMatchObject({ texto: 'A\nmais', linhaFinal: 1 })
  })

  it('o hora/ da linha do lembrete/ é a hora do lembrete e não abre um momento', () => {
    const dia = parse('Manhã.\nhora/11:00 lembrete/ Médico\n/lembrete')
    expect(dia.lembretes[0]).toMatchObject({ hora: '11:00', texto: 'Médico', colunasHora: { de: 0, ate: 10 } })
    expect(dia.blocos).toHaveLength(1)
    expect(parse('lembrete/ hora/9:05 Médico').lembretes[0]).toMatchObject({ hora: '09:05', texto: 'Médico' })
  })

  it('hora/ escrito errado na linha do lembrete ganha o aviso de sempre', () => {
    const dia = parse('hora/25:00 lembrete/ Médico')
    expect(dia.lembretes[0].hora).toBeNull()
    expect(dia.avisos.map((a) => a.tipo)).toEqual(['hora-invalida'])
  })

  it('dentro do lembrete, hora/ e humor/ no começo das linhas não abrem momento nem contam como humor', () => {
    const dia = parse('lembrete/ Médico\nhora/14:00 humor/3\n/lembrete\nhora/15:00 humor/4')
    expect(dia.blocos.map((b) => [b.hora, b.humor])).toEqual([
      [null, null],
      ['15:00', 4],
    ])
    expect(dia.lembretes[0].texto).toBe('Médico\nhora/14:00 humor/3')
  })

  it('o humor/ na linha do lembrete/ não conta como humor', () => {
    expect(parse('humor/3 lembrete/ Médico').blocos[0].humor).toBeNull()
  })

  it('um lembrete/ termina o tópico de terapia aberto', () => {
    const dia = parse('terapia(T)/ Prazos\nlembrete/ Médico')
    expect(dia.topicos[0]).toMatchObject({ texto: 'Prazos', linhaFinal: 0, fechado: false })
    expect(dia.lembretes[0]).toMatchObject({ texto: 'Médico', linhaInicial: 1 })
  })

  it('no meio de uma frase, lembrete/ é texto comum; maiúscula vale', () => {
    expect(parse('preciso de um lembrete/ aqui').lembretes).toEqual([])
    expect(parse('Lembrete/ Médico').lembretes).toHaveLength(1)
  })
})
