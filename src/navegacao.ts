// Qual tela está aberta: um dia ou a Centralizadora. Cada dia tem o próprio endereço
// (ex.: …/#2026-10-19; hoje fica sem nada depois do #), e a Centralizadora fica em …/#central.
// Assim, o gesto de voltar do navegador volta à tela aberta antes.
import { useEffect, useState } from 'react'

const DIA_NO_ENDERECO = /^#(\d{4}-\d{2}-\d{2})$/
const CENTRAL_NO_ENDERECO = '#central'

/** O dia do endereço atual, ou hoje se o endereço não tiver um dia. */
export function diaDoEndereco(hoje: string): string {
  return DIA_NO_ENDERECO.exec(window.location.hash)?.[1] ?? hoje
}

/** true se o endereço atual é o da Centralizadora. */
const centralNoEndereco = () => window.location.hash === CENTRAL_NO_ENDERECO

/**
 * Pedido para a tela do dia ir até um momento: o de um horário ou o de uma linha do texto
 * (cada pedido é um objeto novo, mesmo repetindo o lugar).
 */
export type IrParaHora = { hora?: string; linha?: number }

export function useDiaAberto(hoje: string) {
  const [dia, setDia] = useState(() => diaDoEndereco(hoje))
  const [central, setCentral] = useState(centralNoEndereco)
  const [irParaHora, setIrParaHora] = useState<IrParaHora | undefined>()

  // Voltar e avançar do navegador. Na Centralizadora, o dia de antes continua guardado.
  useEffect(() => {
    const acompanharEndereco = () => {
      const naCentral = centralNoEndereco()
      setCentral(naCentral)
      if (!naCentral) setDia(diaDoEndereco(hoje))
      setIrParaHora(undefined)
    }
    window.addEventListener('popstate', acompanharEndereco)
    window.addEventListener('hashchange', acompanharEndereco)
    return () => {
      window.removeEventListener('popstate', acompanharEndereco)
      window.removeEventListener('hashchange', acompanharEndereco)
    }
  }, [hoje])

  function irPara(hash: string) {
    const { pathname, search } = window.location
    window.history.pushState(null, '', `${pathname}${search}${hash}`)
  }

  /** Abre o dia `data` (AAAA-MM-DD); com `hora` ou `linha`, já no momento desse horário ou dessa linha. */
  function abrirDia(data: string, hora?: string, linha?: number) {
    setIrParaHora(hora !== undefined || linha !== undefined ? { hora, linha } : undefined)
    if (data === dia && !central) return
    irPara(data === hoje ? '' : `#${data}`)
    setDia(data)
    setCentral(false)
  }

  /** Abre a Centralizadora. */
  function abrirCentral() {
    if (central) return
    irPara(CENTRAL_NO_ENDERECO)
    setCentral(true)
  }

  return { dia, central, irParaHora, abrirDia, abrirCentral }
}
