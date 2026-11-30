// Pop-up "Novo lembrete" (Figma: variante "Evento" do componente "Pop-up - New (Terapia/Evento)").
// Título, data, hora (opcional) e nota. Abre e fecha como o pop-up de terapia: aparece esmaecendo
// (0,3 s) sobre a tela desfocada e fecha pelo X, tocando fora, com a tecla Esc ou ao salvar.
// A opção "Período" (lembrete em vários dias) aparece, mas fica para depois do MVP.
// Quem escreve no texto do dia é quem abriu o pop-up (regra do PRODUTO.md: no topo do dia escolhido).
import { useEffect, useId, useRef, useState } from 'react'
import iconeFechar from '../assets/icones/close.svg'
import iconeInterruptor from '../assets/icones/interruptor_desligado.svg'
import './PopUpTerapia.css'
import './PopUpLembrete.css'
import { useAlturaSemTeclado } from './useEspacoDoTeclado.ts'

type Props = {
  /** O dia que o pop-up mostra ao abrir (AAAA-MM-DD). */
  dataInicial: string
  /** Salva o lembrete. `hora` é "HH:MM" ou null. Devolve false se não deu (o pop-up continua aberto). */
  aoSalvar: (lembrete: { data: string; titulo: string; hora: string | null; nota: string }) => Promise<boolean>
  aoFechar: () => void
}

export function PopUpLembrete({ dataInicial, aoSalvar, aoFechar }: Props) {
  const [titulo, setTitulo] = useState('')
  const [data, setData] = useState(dataInicial)
  const [hora, setHora] = useState('')
  const [nota, setNota] = useState('')
  const [salvando, setSalvando] = useState(false)
  const campoDoTitulo = useRef<HTMLInputElement>(null)
  const idDoTitulo = useId()
  const alturaSemTeclado = useAlturaSemTeclado()

  // A tecla Esc também fecha (no computador).
  useEffect(() => {
    const fecharComEsc = (e: KeyboardEvent) => e.key === 'Escape' && aoFechar()
    document.addEventListener('keydown', fecharComEsc)
    return () => document.removeEventListener('keydown', fecharComEsc)
  }, [aoFechar])

  async function salvar() {
    if (salvando) return
    if (titulo.trim() === '' || !/^\d{4}-\d{2}-\d{2}$/.test(data)) {
      campoDoTitulo.current?.focus()
      return
    }
    setSalvando(true)
    const ok = await aoSalvar({ data, titulo, hora: /^\d{2}:\d{2}$/.test(hora) ? hora : null, nota })
    setSalvando(false)
    if (ok) aoFechar()
  }

  return (
    <div className="pop-up-terapia" style={alturaSemTeclado ? { height: alturaSemTeclado } : undefined}>
      <div className="pop-up-terapia__fundo" aria-hidden="true" onClick={aoFechar} />

      <div className="pop-up-terapia__caixa" role="dialog" aria-modal="true" aria-labelledby={idDoTitulo}>
        <div className="pop-up-terapia__cabecalho">
          <h2 id={idDoTitulo} className="pop-up-terapia__titulo">
            Novo lembrete
          </h2>
          <button type="button" className="pop-up-terapia__fechar" aria-label="Fechar" onClick={aoFechar}>
            <img src={iconeFechar} alt="" width={24} height={24} />
          </button>
        </div>

        <input
          ref={campoDoTitulo}
          className="pop-up-lembrete__titulo"
          aria-label="Título do lembrete"
          placeholder="Título"
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
        />

        {/* Figma: "Time Set". A hora é opcional: vazia, o lembrete fica sem hora. */}
        <fieldset className="pop-up-lembrete__horario">
          <legend className="pop-up-terapia__legenda">Horário</legend>
          <div className="pop-up-lembrete__inicio">
            <span>Início:</span>
            <span className="pop-up-lembrete__data-e-hora">
              <input
                type="date"
                className="pop-up-lembrete__campo-curto"
                aria-label="Dia do lembrete"
                value={data}
                required
                onChange={(e) => setData(e.target.value)}
              />
              <input
                type="time"
                className="pop-up-lembrete__campo-curto"
                aria-label="Hora do lembrete (opcional)"
                value={hora}
                onChange={(e) => setHora(e.target.value)}
              />
            </span>
          </div>
          {/* "Período" (lembrete em vários dias) fica para depois do MVP: aparece desligado. */}
          <div className="pop-up-lembrete__periodo" aria-disabled="true">
            <span>Período</span>
            <span className="pop-up-lembrete__interruptor" role="switch" aria-checked="false" aria-label="Período" aria-disabled="true">
              <img src={iconeInterruptor} alt="" width={54} height={54} />
            </span>
          </div>
        </fieldset>

        <div className="pop-up-lembrete__nota">
          <label className="pop-up-terapia__legenda" htmlFor={`${idDoTitulo}-nota`}>
            Nota
          </label>
          <textarea
            id={`${idDoTitulo}-nota`}
            className="pop-up-terapia__campo pop-up-lembrete__campo-da-nota"
            placeholder="Escreva aqui..."
            value={nota}
            onChange={(e) => setNota(e.target.value)}
          />
        </div>

        <button type="button" className="pop-up-terapia__salvar" onClick={salvar}>
          Salvar
        </button>
      </div>
    </div>
  )
}
