import 'fake-indexeddb/auto'
import { EditorView } from '@codemirror/view'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App.tsx'
import { abrirBanco, carregarDia, salvarDia } from './armazenamento/dia.ts'

// Hoje nos testes: quarta-feira, 21/10/2026, às 9h30.
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 9, 21, 9, 30))
  window.history.replaceState(null, '', '/')
  const banco = await abrirBanco()
  await banco.clear('dias')
  banco.close()
})

afterEach(() => {
  vi.useRealTimers()
})

const acharEditor = () => screen.findByRole('textbox', { name: 'Texto do dia' })
const titulo = () => screen.getByRole('heading', { level: 1 }).textContent
const botaoDaBarra = () => screen.getByRole('button', { name: /barra lateral/ })
const barraEstaAberta = () => botaoDaBarra().getAttribute('aria-expanded') === 'true'
const barra = () => within(screen.getByRole('navigation', { name: 'Barra lateral' }))

async function abrirBarra() {
  render(<App />)
  await acharEditor()
  fireEvent.click(botaoDaBarra())
}

describe('App', () => {
  it('abre direto no dia de hoje', async () => {
    render(<App />)
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
    expect(await acharEditor()).toBeInTheDocument()
    expect(titulo()).toContain('21 de Outubro')
  })
})

describe('barra lateral', () => {
  it('abre e fecha pelo botão do canto superior esquerdo', async () => {
    render(<App />)
    await acharEditor()
    expect(barraEstaAberta()).toBe(false)
    expect(botaoDaBarra()).toHaveAccessibleName('Abrir barra lateral')
    fireEvent.click(botaoDaBarra())
    expect(barraEstaAberta()).toBe(true)
    expect(botaoDaBarra()).toHaveAccessibleName('Fechar barra lateral')
    fireEvent.click(botaoDaBarra())
    expect(barraEstaAberta()).toBe(false)
  })

  it('fecha tocando fora dela ou com a tecla Esc', async () => {
    await abrirBarra()
    fireEvent.click(document.querySelector('.barra-lateral__fora')!)
    expect(barraEstaAberta()).toBe(false)
    fireEvent.click(botaoDaBarra())
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(barraEstaAberta()).toBe(false)
  })

  it('mostra o que está no Figma; o que o MVP ainda não prevê não faz nada', async () => {
    await abrirBarra()
    for (const nome of ['Configurações']) {
      const item = barra().getByRole('button', { name: nome })
      expect(item).toHaveAttribute('aria-disabled', 'true')
      fireEvent.click(item)
      expect(barraEstaAberta()).toBe(true)
    }
    expect(barra().getByText('Pesquise aqui....')).toBeInTheDocument()
  })
})

describe('lista de dias', () => {
  const nomesDosDias = () =>
    barra()
      .getAllByRole('button')
      .map((b) => b.textContent ?? '')
      .filter((t) => /\(\d\d\/\d\d\/\d\d\)$/.test(t))

  it('mostra os últimos 30 dias, de hoje para trás, com hoje e ontem marcados', async () => {
    await abrirBarra()
    const nomes = nomesDosDias()
    expect(nomes).toHaveLength(30)
    expect(nomes[0]).toBe('Hoje, Quarta-Feira (21/10/26)')
    expect(nomes[1]).toBe('Ontem, Terça-Feira (20/10/26)')
    expect(nomes[2]).toBe('Segunda-Feira (19/10/26)')
    expect(nomes[29]).toBe('Terça-Feira (22/09/26)')
  })

  it('tocar no nome de um dia abre esse dia, com o próprio endereço, e fecha a barra', async () => {
    await salvarDia('2026-10-19', 'Texto da segunda.')
    await abrirBarra()
    fireEvent.click(barra().getByRole('button', { name: 'Segunda-Feira (19/10/26)' }))
    expect(barraEstaAberta()).toBe(false)
    await waitFor(() => expect(titulo()).toContain('19 de Outubro'))
    expect(window.location.hash).toBe('#2026-10-19')
    const editor = await acharEditor()
    await waitFor(() => expect(EditorView.findFromDOM(editor)!.state.doc.toString()).toBe('Texto da segunda.'))
  })

  it('o gesto de voltar do navegador volta ao dia aberto antes', async () => {
    await abrirBarra()
    fireEvent.click(barra().getByRole('button', { name: 'Segunda-Feira (19/10/26)' }))
    await waitFor(() => expect(titulo()).toContain('19 de Outubro'))
    act(() => {
      window.history.back()
    })
    await waitFor(() => expect(titulo()).toContain('21 de Outubro'))
    expect(window.location.hash).toBe('')
  })

  it('a setinha mostra os horários do dia; tocar num horário abre o dia', async () => {
    await salvarDia('2026-10-20', 'hora/08:30 humor/4\nCafé.\nhora/14:00\nAula.')
    await abrirBarra()
    const seta = await barra().findByRole('button', { name: 'Horários de Ontem, Terça-Feira (20/10/26)' })
    expect(seta).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(seta)
    expect(seta).toHaveAttribute('aria-expanded', 'true')
    fireEvent.click(await barra().findByRole('button', { name: '14:00' }))
    expect(barraEstaAberta()).toBe(false)
    await waitFor(() => expect(titulo()).toContain('20 de Outubro'))
  })

  it('dia sem horário marcado não tem setinha', async () => {
    await salvarDia('2026-10-20', 'hora/08:30\nCafé.')
    await salvarDia('2026-10-19', 'Só texto, sem hora.')
    await abrirBarra()
    await barra().findByRole('button', { name: 'Horários de Ontem, Terça-Feira (20/10/26)' })
    expect(barra().queryByRole('button', { name: /Horários de Segunda-Feira/ })).not.toBeInTheDocument()
    expect(barra().queryByRole('button', { name: /Horários de Domingo/ })).not.toBeInTheDocument()
    expect(barra().getByRole('button', { name: 'Segunda-Feira (19/10/26)' })).toBeInTheDocument()
  })
})

describe('faixa da semana', () => {
  const diasDaFaixa = () =>
    Array.from(document.querySelectorAll('.faixa-da-semana__semana:not([inert]) .faixa-da-semana__dia')) as HTMLElement[]
  const numeros = () => diasDaFaixa().map((d) => d.querySelector('.faixa-da-semana__numero')!.textContent)

  it('mostra a semana do dia aberto, de segunda a domingo, com hoje marcado', async () => {
    await abrirBarra()
    expect(numeros()).toEqual(['19', '20', '21', '22', '23', '24', '25'])
    expect(barra().getByRole('button', { name: /^Hoje, quarta, 21/ })).toHaveAttribute('aria-current', 'date')
  })

  it('um pontinho para cada humor, na cor dele; com mais de 3, três pontinhos e um +', async () => {
    await salvarDia('2026-10-20', 'hora/08:00 humor/2\nhora/12:00 humor/4')
    await salvarDia('2026-10-19', 'humor/1\nhumor/2\nhumor/3\nhumor/5')
    await abrirBarra()
    await waitFor(() => expect(barra().getByRole('button', { name: 'terça, 20: Mal, Bem' })).toBeInTheDocument())
    const terca = barra().getByRole('button', { name: 'terça, 20: Mal, Bem' })
    expect(Array.from(terca.querySelectorAll('.faixa-da-semana__pontinho')).map((p) => p.className)).toEqual([
      'faixa-da-semana__pontinho faixa-da-semana__pontinho--2',
      'faixa-da-semana__pontinho faixa-da-semana__pontinho--4',
    ])
    expect(terca.querySelector('.faixa-da-semana__mais')).toBeNull()
    const segunda = barra().getByRole('button', { name: /^segunda, 19/ })
    expect(segunda.querySelectorAll('.faixa-da-semana__pontinho')).toHaveLength(3)
    expect(segunda.querySelector('.faixa-da-semana__mais')).not.toBeNull()
    expect(barra().getByRole('button', { name: 'quinta, 22' }).querySelectorAll('.faixa-da-semana__pontinho')).toHaveLength(0)
  })

  it('um dia com lembrete ganha a marca no canto', async () => {
    await salvarDia('2026-10-23', 'hora/11:00 lembrete/ Médico\n/lembrete')
    await abrirBarra()
    const sexta = await waitFor(() => barra().getByRole('button', { name: 'sexta, 23, com lembrete' }))
    expect(sexta.querySelector('.faixa-da-semana__lembrete')).not.toBeNull()
    expect(barra().getByRole('button', { name: 'quinta, 22' }).querySelector('.faixa-da-semana__lembrete')).toBeNull()
  })

  it('tocar num dia passado ou futuro abre esse dia', async () => {
    await abrirBarra()
    fireEvent.click(barra().getByRole('button', { name: 'segunda, 19' }))
    await waitFor(() => expect(titulo()).toContain('19 de Outubro'))
    expect(barraEstaAberta()).toBe(false)
    fireEvent.click(botaoDaBarra())
    fireEvent.click(barra().getByRole('button', { name: 'sábado, 24' }))
    await waitFor(() => expect(titulo()).toContain('24 de Outubro'))
    expect(window.location.hash).toBe('#2026-10-24')
  })

  it('num dia futuro, humor é aviso e não vira etiqueta', async () => {
    await salvarDia('2026-10-24', 'humor/4\nLembrar de comprar presente.')
    window.history.replaceState(null, '', '/#2026-10-24')
    render(<App />)
    await acharEditor()
    fireEvent.click(screen.getByRole('button', { name: 'Escrever' }))
    expect(document.querySelector('.etiqueta')).toBeNull()
    // Num dia futuro, a barra de comandos só tem o botão de lembrete.
    const barraDeComandos = screen.getByRole('toolbar', { name: 'Comandos' })
    expect(within(barraDeComandos).getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual([
      'Escrever um lembrete',
    ])
  })

  it('arrastando para o lado, vai para a semana seguinte ou para a anterior', async () => {
    await abrirBarra()
    const janela = document.querySelector('.faixa-da-semana__janela') as HTMLElement
    const arrastar = async (de: number, ate: number) => {
      fireEvent.pointerDown(janela, { clientX: de, pointerId: 1 })
      fireEvent.pointerMove(janela, { clientX: (de + ate) / 2, pointerId: 1 })
      fireEvent.pointerMove(janela, { clientX: ate, pointerId: 1 })
      fireEvent.pointerUp(janela, { clientX: ate, pointerId: 1 })
      await act(() => new Promise((r) => setTimeout(r, 500)))
    }
    await arrastar(200, 100) // para a esquerda: semana seguinte
    expect(numeros()).toEqual(['26', '27', '28', '29', '30', '31', '1'])
    await arrastar(100, 200) // para a direita: volta
    await arrastar(100, 200) // e mais uma semana para trás
    expect(numeros()).toEqual(['12', '13', '14', '15', '16', '17', '18'])
    await arrastar(100, 120) // arraste curto: fica na mesma semana
    expect(numeros()).toEqual(['12', '13', '14', '15', '16', '17', '18'])
  })
})

describe('título do dia', () => {
  const linhaDeCima = () => document.querySelector('.titulo-dia__semana')!.textContent

  it('mostra quão perto de hoje está o dia aberto', async () => {
    render(<App />)
    await acharEditor()
    expect(linhaDeCima()).toBe('Quarta-feira')
    fireEvent.click(botaoDaBarra())
    fireEvent.click(barra().getByRole('button', { name: 'Ontem, Terça-Feira (20/10/26)' }))
    await waitFor(() => expect(linhaDeCima()).toBe('Ontem, terça-feira'))
    fireEvent.click(botaoDaBarra())
    fireEvent.click(barra().getByRole('button', { name: 'sábado, 24' }))
    await waitFor(() => expect(linhaDeCima()).toBe('Sábado, daqui a 3 dias'))
  })
})

describe('dia passado', () => {
  async function abrirOntem() {
    window.history.replaceState(null, '', '/#2026-10-20')
    render(<App />)
    const editor = await acharEditor()
    fireEvent.click(screen.getByRole('button', { name: 'Escrever' }))
    return editor
  }

  it('abre pelo endereço', async () => {
    await abrirOntem()
    expect(titulo()).toContain('20 de Outubro')
  })

  it('a barra de comandos aparece só com o botão de humor (o de hora escreve a hora de agora)', async () => {
    await abrirOntem()
    const barraDeComandos = within(screen.getByRole('toolbar', { name: 'Comandos' }))
    expect(barraDeComandos.queryByRole('button', { name: 'Inserir a hora atual' })).not.toBeInTheDocument()
    expect(barraDeComandos.getByRole('button', { name: 'Escolher o humor' })).toBeInTheDocument()
  })

  it('o botão de humor escreve só humor/N, sem hora', async () => {
    const editor = await abrirOntem()
    fireEvent.click(screen.getByRole('button', { name: 'Escolher o humor' }))
    fireEvent.click(screen.getByRole('button', { name: /^3/ }))
    expect(EditorView.findFromDOM(editor)!.state.doc.toString()).toBe('humor/3\n')
  })

  it('um segundo humor no mesmo bloco não ganha aviso', async () => {
    await salvarDia('2026-10-20', 'humor/2\nDormi mal.\nhumor/4\nMelhorou.')
    await abrirOntem()
    expect(document.querySelector('.comando-erro')).toBeNull()
    expect(document.querySelectorAll('.etiqueta')).toHaveLength(2)
  })

  it('o humor digitado não ganha a hora de agora', async () => {
    const editor = await abrirOntem()
    const vista = EditorView.findFromDOM(editor)!
    act(() => {
      vista.dispatch({ changes: { from: 0, insert: 'humor/3' }, userEvent: 'input.type' })
    })
    act(() => {
      vista.dispatch({ changes: { from: vista.state.doc.length, insert: '\nDormi mal.' }, selection: { anchor: vista.state.doc.length + 11 }, userEvent: 'input.type' })
    })
    expect(vista.state.doc.toString()).toBe('humor/3\nDormi mal.')
    await waitFor(async () => expect(await carregarDia('2026-10-20')).toBe('humor/3\nDormi mal.'))
  })
})

describe('Centralizadora (card Tópicos de terapia)', () => {
  const card = () => within(screen.getByRole('region', { name: 'Terapia' }))
  const textosDaLista = () =>
    card()
      .queryAllByRole('listitem')
      .map((li) => li.textContent)

  async function abrirCentral() {
    await abrirBarra()
    fireEvent.click(barra().getByRole('button', { name: 'Central' }))
    return screen.findByRole('region', { name: 'Terapia' })
  }

  it('"Ver calendário" da barra lateral também leva à Central (provisório, até a tela do calendário)', async () => {
    await abrirBarra()
    fireEvent.click(barra().getByRole('button', { name: 'Ver calendário' }))
    expect(await screen.findByRole('region', { name: 'Calendário' })).toBeInTheDocument()
    expect(window.location.hash).toBe('#central')
    expect(barraEstaAberta()).toBe(false)
  })

  it('abre pelo botão Central, e o botão vira Diário, que volta ao dia', async () => {
    await abrirCentral()
    expect(window.location.hash).toBe('#central')
    expect(screen.queryByRole('textbox', { name: 'Texto do dia' })).not.toBeInTheDocument()
    fireEvent.click(botaoDaBarra())
    fireEvent.click(barra().getByRole('button', { name: 'Diário' }))
    expect(await acharEditor()).toBeInTheDocument()
    expect(window.location.hash).toBe('')
    expect(barra().getByRole('button', { name: 'Central' })).toBeInTheDocument()
  })

  it('sem tópicos, o card mostra a dica do terapia/', async () => {
    await abrirCentral()
    expect(
      await card().findByText('Ainda nada por aqui. Registre um tópico escrevendo terapia/ no seu dia.'),
    ).toBeInTheDocument()
    fireEvent.click(card().getByRole('tab', { name: 'Arquivos' }))
    expect(card().getByText('Nenhum tópico arquivado ainda.')).toBeInTheDocument()
  })

  it('lista os abertos e os arquivados de todos os dias, o mais novo em cima', async () => {
    await salvarDia('2026-10-19', 'terapia(T)/ Prazos\n/terapia\nhora/15:00 terapia(F)/ Sono')
    await salvarDia('2026-10-20', 'terapia(T)/ Família')
    await abrirCentral()
    await waitFor(() => expect(textosDaLista()).toEqual(['Família| 20/10/26', 'Prazos| 19/10/26']))
    fireEvent.click(card().getByRole('tab', { name: 'Arquivos' }))
    expect(textosDaLista()).toEqual(['Sono| 19/10/26'])
  })

  it('tocar no círculo arquiva o tópico (T vira F); Desfazer devolve', async () => {
    await salvarDia('2026-10-20', 'Manhã.\nterapia(T)/ Família')
    await abrirCentral()
    fireEvent.click(await card().findByRole('checkbox', { name: 'Falado na terapia: Família' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Tópico arquivado')
    expect(await carregarDia('2026-10-20')).toBe('Manhã.\nterapia(F)/ Família')
    await waitFor(() => expect(textosDaLista()).toEqual([]))

    fireEvent.click(screen.getByRole('button', { name: 'Desfazer' }))
    await waitFor(() => expect(textosDaLista()).toEqual(['Família| 20/10/26']))
    expect(await carregarDia('2026-10-20')).toBe('Manhã.\nterapia(T)/ Família')
  })

  it('nos Arquivos, tocar no círculo devolve o tópico para Abertos', async () => {
    await salvarDia('2026-10-20', 'terapia(F)/ Família')
    await abrirCentral()
    fireEvent.click(card().getByRole('tab', { name: 'Arquivos' }))
    fireEvent.click(await card().findByRole('checkbox', { name: 'Falado na terapia: Família' }))
    await waitFor(async () => expect(await carregarDia('2026-10-20')).toBe('terapia(T)/ Família'))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('tocar no texto abre o dia do tópico', async () => {
    await salvarDia('2026-10-19', 'Manhã.\nterapia(T)/ Prazos')
    await abrirCentral()
    fireEvent.click(await card().findByRole('button', { name: /Prazos/ }))
    expect(await acharEditor()).toBeInTheDocument()
    expect(window.location.hash).toBe('#2026-10-19')
  })
})

describe('pop-up "Tópico de terapia"', () => {
  const card = () => within(screen.getByRole('region', { name: 'Terapia' }))
  const popUp = () => within(screen.getByRole('dialog', { name: 'Tópico de terapia' }))

  async function abrirPopUp() {
    await abrirBarra()
    fireEvent.click(barra().getByRole('button', { name: 'Central' }))
    await screen.findByRole('region', { name: 'Terapia' })
    fireEvent.click(card().getByRole('button', { name: 'Novo Tópico' }))
    return screen.getByRole('dialog', { name: 'Tópico de terapia' })
  }

  it('ao salvar, escreve no fim do texto de hoje, com a hora atual e o humor, e o tópico aparece em Abertos', async () => {
    await salvarDia('2026-10-21', 'Acordei.')
    await abrirPopUp()
    fireEvent.change(popUp().getByRole('textbox', { name: 'Texto do tópico' }), { target: { value: 'Prazos' } })
    fireEvent.click(popUp().getByRole('button', { name: '2 · Mal' }))
    expect(popUp().getByRole('button', { name: '2 · Mal' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(popUp().getByRole('button', { name: 'Salvar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(await carregarDia('2026-10-21')).toBe('Acordei.\nhora/09:30 humor/2 terapia(T)/ Prazos\n/terapia')
    expect(card().getByRole('button', { name: /Prazos/ })).toBeInTheDocument()
  })

  it('sem humor, o humor/ não entra; tocar de novo no humor desmarca', async () => {
    await abrirPopUp()
    fireEvent.change(popUp().getByRole('textbox', { name: 'Texto do tópico' }), { target: { value: 'Família' } })
    fireEvent.click(popUp().getByRole('button', { name: '4 · Bem' }))
    fireEvent.click(popUp().getByRole('button', { name: '4 · Bem' }))
    fireEvent.click(popUp().getByRole('button', { name: 'Salvar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(await carregarDia('2026-10-21')).toBe('hora/09:30 terapia(T)/ Família\n/terapia')
  })

  it('com o texto vazio, Salvar não salva nem fecha', async () => {
    await abrirPopUp()
    fireEvent.click(popUp().getByRole('button', { name: 'Salvar' }))
    await act(async () => {})
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(await carregarDia('2026-10-21')).toBe('')
  })

  it('fecha pelo X sem escrever nada', async () => {
    await abrirPopUp()
    fireEvent.change(popUp().getByRole('textbox', { name: 'Texto do tópico' }), { target: { value: 'Prazos' } })
    fireEvent.click(popUp().getByRole('button', { name: 'Fechar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(await carregarDia('2026-10-21')).toBe('')
  })
})

describe('card Calendário da Centralizadora', () => {
  const calendario = () => within(screen.getByRole('region', { name: 'Calendário' }))

  async function abrirCentral() {
    await abrirBarra()
    fireEvent.click(barra().getByRole('button', { name: 'Central' }))
    return screen.findByRole('region', { name: 'Calendário' })
  }

  it('abre no mês de hoje, com hoje destacado, em cima do Novo Lembrete e do card de terapia', async () => {
    await abrirCentral()
    expect(calendario().getByText('Outubro')).toBeInTheDocument()
    expect(calendario().getByText('2026')).toBeInTheDocument()
    expect(calendario().getByRole('button', { name: /^Hoje, 21 de Outubro/ })).toHaveAttribute('aria-current', 'date')
    const ordem = [
      screen.getByRole('region', { name: 'Calendário' }),
      screen.getByRole('button', { name: 'Novo Lembrete' }),
      screen.getByRole('region', { name: 'Terapia' }),
    ]
    expect(ordem[0].compareDocumentPosition(ordem[1]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(ordem[1].compareDocumentPosition(ordem[2]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('cada dia mostra os humores e a marca de lembrete', async () => {
    await salvarDia('2026-10-20', 'hora/08:00 humor/2\nhora/12:00 humor/4')
    await salvarDia('2026-10-28', 'lembrete/ Médico\n/lembrete')
    await abrirCentral()
    const terca = await calendario().findByRole('button', { name: '20 de Outubro: Mal, Bem' })
    expect(terca.querySelectorAll('.card-calendario__pontinho')).toHaveLength(2)
    expect(calendario().getByRole('button', { name: '28 de Outubro, com lembrete' }).querySelector('.card-calendario__marca')).not.toBeNull()
  })

  it('as setas trocam o mês e o ano', async () => {
    await abrirCentral()
    fireEvent.click(calendario().getByRole('button', { name: 'Mês seguinte' }))
    fireEvent.click(calendario().getByRole('button', { name: 'Mês seguinte' }))
    fireEvent.click(calendario().getByRole('button', { name: 'Mês seguinte' }))
    expect(calendario().getByText('Janeiro')).toBeInTheDocument()
    expect(calendario().getByText('2027')).toBeInTheDocument()
    fireEvent.click(calendario().getByRole('button', { name: 'Ano anterior' }))
    expect(calendario().getByText('2026')).toBeInTheDocument()
    expect(calendario().getByRole('button', { name: '1 de Janeiro' })).toBeInTheDocument()
  })

  it('tocar num dia abre esse dia', async () => {
    await abrirCentral()
    fireEvent.click(calendario().getByRole('button', { name: '15 de Outubro' }))
    await waitFor(() => expect(titulo()).toContain('15 de Outubro'))
    expect(window.location.hash).toBe('#2026-10-15')
  })
})

describe('pop-up "Novo lembrete"', () => {
  const popUp = () => within(screen.getByRole('dialog', { name: 'Novo lembrete' }))

  it('pela barra lateral: escreve o lembrete no topo do dia escolhido, com a hora e a nota', async () => {
    await salvarDia('2026-10-28', 'Viagem.')
    await abrirBarra()
    fireEvent.click(barra().getByRole('button', { name: 'Novo lembrete' }))
    expect(barraEstaAberta()).toBe(false)
    fireEvent.change(popUp().getByRole('textbox', { name: 'Título do lembrete' }), { target: { value: 'Médico' } })
    fireEvent.change(popUp().getByLabelText('Dia do lembrete'), { target: { value: '2026-10-28' } })
    fireEvent.change(popUp().getByLabelText('Hora do lembrete (opcional)'), { target: { value: '12:00' } })
    fireEvent.change(popUp().getByRole('textbox', { name: 'Nota' }), { target: { value: 'levar os exames' } })
    fireEvent.click(popUp().getByRole('button', { name: 'Salvar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(await carregarDia('2026-10-28')).toBe('hora/12:00 lembrete/ Médico\nlevar os exames\n/lembrete\nViagem.')
  })

  it('pela Central, sem hora; abre no dia de hoje', async () => {
    await abrirBarra()
    fireEvent.click(barra().getByRole('button', { name: 'Central' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Novo Lembrete' }))
    expect(popUp().getByLabelText('Dia do lembrete')).toHaveValue('2026-10-21')
    fireEvent.change(popUp().getByRole('textbox', { name: 'Título do lembrete' }), { target: { value: 'Pagar a conta' } })
    fireEvent.click(popUp().getByRole('button', { name: 'Salvar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(await carregarDia('2026-10-21')).toBe('lembrete/ Pagar a conta\n/lembrete')
    // O calendário da Central já mostra a marca no dia.
    expect(await screen.findByRole('button', { name: /21 de Outubro, com lembrete/ })).toBeInTheDocument()
  })

  it('sem título, Salvar não salva; o X fecha sem escrever', async () => {
    await abrirBarra()
    fireEvent.click(barra().getByRole('button', { name: 'Novo lembrete' }))
    fireEvent.click(popUp().getByRole('button', { name: 'Salvar' }))
    await act(async () => {})
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    fireEvent.click(popUp().getByRole('button', { name: 'Fechar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(await carregarDia('2026-10-21')).toBe('')
  })

  it('no dia aberto, o texto que ainda não foi salvo não se perde, e o lembrete aparece na tela', async () => {
    render(<App />)
    const editor = await acharEditor()
    act(() => {
      EditorView.findFromDOM(editor)!.dispatch({ changes: { from: 0, insert: 'Acordei.' } })
    })
    fireEvent.click(botaoDaBarra())
    fireEvent.click(barra().getByRole('button', { name: 'Novo lembrete' }))
    fireEvent.change(popUp().getByRole('textbox', { name: 'Título do lembrete' }), { target: { value: 'Médico' } })
    fireEvent.click(popUp().getByRole('button', { name: 'Salvar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(await carregarDia('2026-10-21')).toBe('lembrete/ Médico\n/lembrete\nAcordei.')
    await waitFor(() => expect(EditorView.findFromDOM(screen.getByRole('textbox', { name: 'Texto do dia' }))!.state.doc.toString()).toBe('lembrete/ Médico\n/lembrete\nAcordei.'))
  })
})
