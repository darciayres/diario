// Card Calendário da Centralizadora (Figma: "Centralizadora Calendário", com os dias "Data M",
// variante Calendar). O mês, de segunda a domingo; cada dia com um pontinho por humor, na cor do
// humor e na ordem do texto (até 3 e um "+" se houver mais), e a marca de lembrete no canto.
// Hoje fica destacado. As setas trocam o mês e o ano; tocar num dia abre esse dia.
// "ver calendário" aparece, mas ainda não faz nada (o calendário em tela cheia foi adiado).
import { useState } from 'react'
import iconeMais from '../assets/icones/add.svg'
import iconeVoltar from '../assets/icones/arrow_back_ios_24.svg'
import iconeAvancar from '../assets/icones/arrow_forward_ios_24.svg'
import iconeVerCalendario from '../assets/icones/arrow_forward_ios_14_primaria.svg'
import iconeMarcaDeLembrete from '../assets/icones/lembrete_marca.svg'
import iconeMarcaDeLembreteFundo from '../assets/icones/lembrete_marca_fundo.svg'
import { nomeDoMes, semanasDoMes } from '../datas.ts'
import { NOMES_DO_HUMOR } from '../humor.ts'
import { MAXIMO_DE_PONTINHOS, type ResumoDoDia } from '../resumoDoDia.ts'
import './CardCalendario.css'

const LETRAS_DA_SEMANA = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']

type Props = {
  /** Hoje, no formato AAAA-MM-DD: o card abre no mês de hoje, com hoje destacado. */
  hoje: string
  /** Os humores e o lembrete de cada dia que tem texto (AAAA-MM-DD). */
  resumos: Record<string, ResumoDoDia>
  aoAbrirDia: (data: string) => void
}

export function CardCalendario({ hoje, resumos, aoAbrirDia }: Props) {
  const [ano, setAno] = useState(() => Number(hoje.slice(0, 4)))
  const [mes, setMes] = useState(() => Number(hoje.slice(5, 7)))

  function trocarMes(passo: number) {
    const total = ano * 12 + (mes - 1) + passo
    setAno(Math.floor(total / 12))
    setMes((total % 12) + 1)
  }

  function dia(data: string) {
    const { humores, lembrete } = resumos[data] ?? { humores: [], lembrete: false }
    const ehHoje = data === hoje
    const numero = Number(data.slice(8))
    const nomes = humores.map((h) => NOMES_DO_HUMOR[h]).join(', ')
    return (
      <button
        type="button"
        className={`card-calendario__dia${ehHoje ? ' card-calendario__dia--hoje' : ''}`}
        aria-label={`${ehHoje ? 'Hoje, ' : ''}${numero} de ${nomeDoMes(mes)}${nomes ? `: ${nomes}` : ''}${lembrete ? ', com lembrete' : ''}`}
        aria-current={ehHoje ? 'date' : undefined}
        onClick={() => aoAbrirDia(data)}
      >
        <span>{numero}</span>
        <span className="card-calendario__pontinhos" aria-hidden="true">
          {humores.slice(0, MAXIMO_DE_PONTINHOS).map((humor, i) => (
            <span key={i} className="card-calendario__pontinho" style={{ background: `var(--humor-${humor})` }} />
          ))}
          {humores.length > MAXIMO_DE_PONTINHOS && (
            <span className="card-calendario__mais">
              <img src={iconeMais} alt="" width={6} height={6} />
            </span>
          )}
        </span>
        {lembrete && (
          <span className="card-calendario__marca" aria-hidden="true">
            <img className="card-calendario__lembrete-fundo" src={iconeMarcaDeLembreteFundo} alt="" />
            <img className="card-calendario__lembrete-frente" src={iconeMarcaDeLembrete} alt="" />
          </span>
        )}
      </button>
    )
  }

  return (
    <section className="card-calendario" aria-labelledby="card-calendario-titulo">
      <div className="card-calendario__topo">
        <h2 id="card-calendario-titulo" className="card-calendario__titulo">
          Calendário
        </h2>
        {/* O calendário em tela cheia foi adiado: o link aparece, mas ainda não faz nada. */}
        <button type="button" className="card-calendario__ver" aria-disabled="true" onClick={() => {}}>
          ver calendário
          <img src={iconeVerCalendario} alt="" width={14} height={14} />
        </button>
      </div>

      <div className="card-calendario__corpo">
        <div className="card-calendario__cartao">
          <div className="card-calendario__navegacao">
            <div className="card-calendario__seletor">
              <button type="button" className="card-calendario__seta" aria-label="Mês anterior" onClick={() => trocarMes(-1)}>
                <img src={iconeVoltar} alt="" width={24} height={24} />
              </button>
              <span className="card-calendario__nome" aria-live="polite">
                {nomeDoMes(mes)}
              </span>
              <button type="button" className="card-calendario__seta" aria-label="Mês seguinte" onClick={() => trocarMes(1)}>
                <img src={iconeAvancar} alt="" width={24} height={24} />
              </button>
            </div>
            <div className="card-calendario__seletor">
              <button type="button" className="card-calendario__seta" aria-label="Ano anterior" onClick={() => trocarMes(-12)}>
                <img src={iconeVoltar} alt="" width={24} height={24} />
              </button>
              <span className="card-calendario__nome" aria-live="polite">
                {ano}
              </span>
              <button type="button" className="card-calendario__seta" aria-label="Ano seguinte" onClick={() => trocarMes(12)}>
                <img src={iconeAvancar} alt="" width={24} height={24} />
              </button>
            </div>
          </div>

          <div className="card-calendario__letras" aria-hidden="true">
            {LETRAS_DA_SEMANA.map((letra, i) => (
              <span key={i}>{letra}</span>
            ))}
          </div>

          <div className="card-calendario__mes">
            {semanasDoMes(ano, mes)
              .flat()
              .map((data, i) => (data ? <div key={data}>{dia(data)}</div> : <div key={`vazio-${i}`} />))}
          </div>
        </div>

        {/* Legenda dos humores: o ponto e o nome (nunca só a cor). */}
        <ul className="card-calendario__legenda">
          {[1, 2, 3, 4, 5].map((n) => (
            <li key={n}>
              <span className="card-calendario__ponto-da-legenda" style={{ background: `var(--humor-${n})` }} />
              {NOMES_DO_HUMOR[n]}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
