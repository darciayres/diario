// Barra de comandos do Escritor ("command bar" no Figma), fixa logo acima do teclado.
// No MVP ficam os botões de hora, de humor, de terapia e de lembrete; sentimento e apelido ficam
// escondidos. Quais aparecem depende do dia (veja "Dias que não são hoje" no PRODUTO.md).
import { useState, type CSSProperties } from 'react'
import iconeRecolher from '../assets/icones/chevron_right.svg'
import iconeHora from '../assets/icones/alarm.svg'
import iconeHumor from '../assets/icones/sentiment_satisfied_alt.svg'
import iconeTerapia from '../assets/icones/supervised_user_circle.svg'
import iconeLembrete from '../assets/icones/bookmark_add.svg'
import { NOMES_DO_HUMOR } from '../humor.ts'
import './BarraDeComandos.css'
import { naoTirarFoco } from './naoTirarFoco.ts'

type Props = {
  /** true quando o teclado do celular está aberto. */
  tecladoAberto: boolean
  /** false em dias que não são hoje: o botão de hora some (ele escreve a hora de agora). Padrão: true. */
  mostrarHora?: boolean
  /** false em dias futuros: o botão de humor some (ninguém registra humor num dia que não chegou). Padrão: true. */
  mostrarHumor?: boolean
  /** false em dias futuros: lá, a barra só tem o lembrete. Padrão: true. */
  mostrarTerapia?: boolean
  /** false em dias passados: o lembrete é para hoje ou para um dia que vai chegar. Padrão: true. */
  mostrarLembrete?: boolean
  /** Quanto da parte de baixo da tela o teclado cobre, em pixels: a barra fica logo acima dele. */
  espacoDoTeclado: number
  /** true quando o teclado começou a descer: a barra desce junto e some atrás dele. */
  saindo?: boolean
  aoInserirHora: () => void
  aoEscolherHumor: (humor: number) => void
  aoEscreverTerapia: () => void
  aoEscreverLembrete?: () => void
  /** Devolve o foco ao texto depois de um toque (garantia extra para o teclado não descer). */
  aoTocar?: () => void
}


// No Safari do iPhone (fora do app instalado), a "pílula" do endereço fica por cima do conteúdo,
// logo acima do teclado. Esta folga deixa a barra de comandos acima dela.
const FOLGA_DO_SAFARI = 16

function ehSafariDoIphone(): boolean {
  const ehIphone = /iP(hone|ad|od)/.test(navigator.userAgent)
  const instalado = window.matchMedia?.('(display-mode: standalone)').matches ?? false
  return ehIphone && !instalado
}

export function BarraDeComandos({
  tecladoAberto,
  mostrarHora = true,
  mostrarHumor = true,
  mostrarTerapia = true,
  mostrarLembrete = true,
  espacoDoTeclado,
  saindo = false,
  aoInserirHora,
  aoEscolherHumor,
  aoEscreverTerapia,
  aoEscreverLembrete,
  aoTocar,
}: Props) {
  const [humorAberto, setHumorAberto] = useState(false)
  // A setinha recolhe os botões e mostra de novo (animação do Figma: 0,3 s).
  const [recolhida, setRecolhida] = useState(false)

  return (
    <div
      className={`barra-comandos${saindo ? ' barra-comandos--saindo' : ''}`}
      style={
        tecladoAberto
          ? ({
              '--folga-inferior': `${espacoDoTeclado + (ehSafariDoIphone() ? FOLGA_DO_SAFARI : 0)}px`,
            } as CSSProperties)
          : undefined
      }
      onKeyDown={(e) => e.key === 'Escape' && setHumorAberto(false)}
    >
      {/* Fica sempre na página para poder aparecer e sumir com animação; fechado, não recebe toques. */}
      <div
        className={`humor-popup${humorAberto ? ' humor-popup--aberto' : ''}`}
        role="group"
        aria-label="Escolha o humor"
        aria-hidden={!humorAberto}
        inert={!humorAberto}
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            className="humor-popup__celula"
            aria-label={`${n} · ${NOMES_DO_HUMOR[n]}`}
            {...naoTirarFoco}
            onClick={() => {
              setHumorAberto(false)
              aoEscolherHumor(n)
            }}
          >
            <span className="humor-popup__ponto" style={{ background: `var(--humor-${n})` }} aria-hidden="true" />
            <span aria-hidden="true">{n}</span>
          </button>
        ))}
      </div>

      <div className="barra-comandos__linha">
        <div
          className={`barra-comandos__botoes${recolhida ? ' barra-comandos__botoes--recolhida' : ''}`}
          role="toolbar"
          aria-label="Comandos"
          aria-hidden={recolhida}
          inert={recolhida}
        >
          {mostrarHora && (
            <button
              type="button"
              className="barra-comandos__botao"
              aria-label="Inserir a hora atual"
              {...naoTirarFoco}
              onClick={() => {
                setHumorAberto(false)
                aoInserirHora()
              }}
            >
              <img src={iconeHora} alt="" width={24} height={24} />
            </button>
          )}
          {mostrarHumor && (
            <button
              type="button"
              className="barra-comandos__botao"
              aria-label="Escolher o humor"
              aria-expanded={humorAberto}
              {...naoTirarFoco}
              onClick={() => {
                setHumorAberto((aberto) => !aberto)
                aoTocar?.()
              }}
            >
              <img src={iconeHumor} alt="" width={24} height={24} />
            </button>
          )}
          {/* Figma: "falar na terapia", depois da hora e do humor. */}
          {mostrarTerapia && (
            <button
              type="button"
              className="barra-comandos__botao"
              aria-label="Escrever um tópico de terapia"
              {...naoTirarFoco}
              onClick={() => {
                setHumorAberto(false)
                aoEscreverTerapia()
              }}
            >
              <img src={iconeTerapia} alt="" width={24} height={24} />
            </button>
          )}
          {/* Figma: "lembrete" (ícone bookmark_add). */}
          {mostrarLembrete && (
            <button
              type="button"
              className="barra-comandos__botao"
              aria-label="Escrever um lembrete"
              {...naoTirarFoco}
              onClick={() => {
                setHumorAberto(false)
                aoEscreverLembrete?.()
              }}
            >
              <img src={iconeLembrete} alt="" width={24} height={24} />
            </button>
          )}
        </div>
        <button
          type="button"
          className={`barra-comandos__recolher${recolhida ? ' barra-comandos__recolher--recolhida' : ''}`}
          aria-label={recolhida ? 'Mostrar a barra de comandos' : 'Recolher a barra de comandos'}
          aria-expanded={!recolhida}
          {...naoTirarFoco}
          onClick={() => {
            setHumorAberto(false)
            setRecolhida((r) => !r)
          }}
        >
          <img src={iconeRecolher} alt="" width={28} height={28} />
        </button>
      </div>
    </div>
  )
}
