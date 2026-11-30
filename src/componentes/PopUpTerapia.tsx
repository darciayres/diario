// Pop-up "Tópico de terapia" (Figma: quadro "Pop-up Terapia", com a variante "Terapia 2" do
// componente "Pop-up - New (Terapia/Evento)": sem título, só o texto e o humor).
// Abre pelo botão Novo Tópico do card Tópicos de terapia. Animação do protótipo: aparece
// esmaecendo (Dissolve, 0,3 s, ease-out), sobre a tela desfocada. Fecha pelo X, tocando fora,
// com a tecla Esc ou ao salvar. Quem escreve no texto do dia é quem abriu o pop-up (regra do
// PRODUTO.md: no fim do texto de hoje, com a hora atual).
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import iconeFechar from '../assets/icones/close.svg'
import { NOMES_DO_HUMOR } from '../humor.ts'
import './PopUpTerapia.css'
import { useAlturaSemTeclado } from './useEspacoDoTeclado.ts'

type Props = {
  /** Salva o tópico. Devolve false se não deu para salvar (o pop-up continua aberto). */
  aoSalvar: (texto: string, humor: number | null) => Promise<boolean>
  aoFechar: () => void
}

export function PopUpTerapia({ aoSalvar, aoFechar }: Props) {
  const [texto, setTexto] = useState('')
  const [humor, setHumor] = useState<number | null>(null)
  const [salvando, setSalvando] = useState(false)
  const campo = useRef<HTMLTextAreaElement>(null)
  const titulo = useId()
  // A mesma altura da tela sem o teclado: o pop-up fica centralizado na parte que aparece.
  const alturaSemTeclado = useAlturaSemTeclado()

  // A tecla Esc também fecha (no computador).
  useEffect(() => {
    const fecharComEsc = (e: KeyboardEvent) => e.key === 'Escape' && aoFechar()
    document.addEventListener('keydown', fecharComEsc)
    return () => document.removeEventListener('keydown', fecharComEsc)
  }, [aoFechar])

  async function salvar() {
    if (salvando) return
    if (texto.trim() === '') {
      campo.current?.focus()
      return
    }
    setSalvando(true)
    const ok = await aoSalvar(texto, humor)
    setSalvando(false)
    if (ok) aoFechar()
  }

  return (
    <div className="pop-up-terapia" style={alturaSemTeclado ? { height: alturaSemTeclado } : undefined}>
      {/* A tela desfocada atrás do pop-up: tocar nela fecha, sem salvar. */}
      <div className="pop-up-terapia__fundo" aria-hidden="true" onClick={aoFechar} />

      <div className="pop-up-terapia__caixa" role="dialog" aria-modal="true" aria-labelledby={titulo}>
        <div className="pop-up-terapia__cabecalho">
          <h2 id={titulo} className="pop-up-terapia__titulo">
            Tópico de terapia
          </h2>
          <button type="button" className="pop-up-terapia__fechar" aria-label="Fechar" onClick={aoFechar}>
            <img src={iconeFechar} alt="" width={24} height={24} />
          </button>
        </div>

        <textarea
          ref={campo}
          className="pop-up-terapia__campo"
          aria-label="Texto do tópico"
          placeholder="Escreva aqui..."
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />

        {/* Figma: "Tábua de Humor - Popup Terapia". O humor é opcional; tocar de novo desmarca. */}
        <fieldset className="pop-up-terapia__humor">
          <legend className="pop-up-terapia__legenda">Determine seu humor</legend>
          <div className="pop-up-terapia__humores">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                className="pop-up-terapia__opcao"
                style={{ '--cor-do-humor': `var(--humor-${n})` } as CSSProperties}
                aria-pressed={humor === n}
                aria-label={`${n} · ${NOMES_DO_HUMOR[n]}`}
                onClick={() => setHumor(humor === n ? null : n)}
              >
                <span className="pop-up-terapia__ponto" aria-hidden="true" />
                <span aria-hidden="true">{n}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <button type="button" className="pop-up-terapia__salvar" onClick={salvar}>
          Salvar
        </button>
      </div>
    </div>
  )
}
