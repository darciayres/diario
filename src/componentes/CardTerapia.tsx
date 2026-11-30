// Card Tópicos de terapia da Centralizadora (Figma: componente "Terapia", tipos abertos e arquivos,
// com o item "Frame 192" e o check circular). Regras na seção Terapia do PRODUTO.md:
// - abas Abertos e Arquivos, o tópico mais novo em cima; a lista rola dentro do card;
// - tocar no círculo marca como concluído (T vira F) ou devolve dos Arquivos (F vira T);
//   o item sai da lista com uma animação curta, e, ao arquivar, um aviso com Desfazer aparece;
// - tocar no texto abre o dia do tópico, no momento em que ele começa.
// O botão Novo Tópico abre o pop-up "Tópico de terapia" (quem abre é a Centralizadora).
// A busca aparece, mas ainda não faz nada.
import { useEffect, useRef, useState } from 'react'
import iconeBusca from '../assets/icones/search.svg'
import iconeAberto from '../assets/icones/terapia_aberto.svg'
import iconeConcluido from '../assets/icones/terapia_concluido.svg'
import iconeNovoTopico from '../assets/icones/transcribe.svg'
import { dataCurta, type ItemDaLista } from '../terapia/topicos.ts'
import './CardTerapia.css'

type Aba = 'abertos' | 'arquivos'

/** Quanto dura a saída de um item da lista (em milissegundos). Igual à transição do CSS. */
export const DURACAO_DA_SAIDA = 200
/** Quanto tempo o aviso "Tópico arquivado" fica na tela (em milissegundos). */
export const DURACAO_DO_AVISO = 5000

/** Identifica um tópico: o dia e onde o comando começa no texto. */
const chave = (item: ItemDaLista) => `${item.data}:${item.inicioDoComando}`

const menosMovimento = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

type Props = {
  /** Os tópicos de todos os dias, o mais novo em cima. null enquanto lê do aparelho. */
  itens: ItemDaLista[] | null
  /** Marca o tópico como concluído ou o devolve para abertos. Devolve o item depois da troca (ou null se não deu). */
  aoTrocar: (item: ItemDaLista) => Promise<ItemDaLista | null>
  /** Abre o dia do tópico. */
  aoAbrir: (item: ItemDaLista) => void
  /** Abre o pop-up "Tópico de terapia". */
  aoNovoTopico: () => void
}

export function CardTerapia({ itens, aoTrocar, aoAbrir, aoNovoTopico }: Props) {
  const [aba, setAba] = useState<Aba>('abertos')
  const [saindo, setSaindo] = useState<ReadonlySet<string>>(new Set())
  const [arquivado, setArquivado] = useState<ItemDaLista | null>(null)
  const temporizadorDoAviso = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(temporizadorDoAviso.current), [])

  const daAba = (itens ?? []).filter((item) => item.aberto === (aba === 'abertos'))

  function mostrarAviso(item: ItemDaLista | null) {
    window.clearTimeout(temporizadorDoAviso.current)
    setArquivado(item)
    if (item) temporizadorDoAviso.current = window.setTimeout(() => setArquivado(null), DURACAO_DO_AVISO)
  }

  async function trocar(item: ItemDaLista) {
    const k = chave(item)
    if (saindo.has(k)) return
    // O item esmaece e encolhe enquanto o texto do dia é salvo; depois sai da lista.
    setSaindo((atuais) => new Set(atuais).add(k))
    const espera = menosMovimento() ? 0 : DURACAO_DA_SAIDA
    const [depois] = await Promise.all([aoTrocar(item), new Promise((ok) => window.setTimeout(ok, espera))])
    setSaindo((atuais) => {
      const novos = new Set(atuais)
      novos.delete(k)
      return novos
    })
    if (depois && item.aberto) mostrarAviso(depois)
  }

  async function desfazer() {
    const item = arquivado
    mostrarAviso(null)
    if (item) await aoTrocar(item)
  }

  return (
    <section className="card-terapia" aria-labelledby="card-terapia-titulo">
      <h2 id="card-terapia-titulo" className="card-terapia__titulo">
        Terapia
      </h2>

      <div className="card-terapia__controles">
        <div className="card-terapia__abas" role="tablist" aria-label="Tópicos de terapia">
          <span className={`card-terapia__marcador card-terapia__marcador--${aba}`} aria-hidden="true" />
          {(['abertos', 'arquivos'] as const).map((qual) => (
            <button
              key={qual}
              type="button"
              role="tab"
              id={`card-terapia-aba-${qual}`}
              aria-selected={aba === qual}
              aria-controls="card-terapia-lista"
              className="card-terapia__aba"
              onClick={() => setAba(qual)}
            >
              {qual === 'abertos' ? 'Abertos' : 'Arquivos'}
            </button>
          ))}
        </div>

        {/* Busca (Figma: "Search"). Ainda não faz nada no MVP. */}
        <div className="card-terapia__busca" aria-disabled="true">
          <span>Pesquise aqui....</span>
          <img src={iconeBusca} alt="" width={24} height={24} />
        </div>
      </div>

      <div className="card-terapia__corpo">
        <div
          className="card-terapia__lista"
          id="card-terapia-lista"
          role="tabpanel"
          aria-labelledby={`card-terapia-aba-${aba}`}
        >
          {itens !== null && daAba.length === 0 && (
            <p className="card-terapia__vazio">
              {aba === 'abertos'
                ? 'Ainda nada por aqui. Registre um tópico escrevendo terapia/ no seu dia.'
                : 'Nenhum tópico arquivado ainda.'}
            </p>
          )}
          {daAba.length > 0 && (
            <ul>
              {daAba.map((item) => (
                <li
                  key={chave(item)}
                  className={`card-terapia__item${saindo.has(chave(item)) ? ' card-terapia__item--saindo' : ''}${item.aberto ? '' : ' card-terapia__item--concluido'}`}
                >
                  <div className="card-terapia__linha">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={!item.aberto}
                      aria-label={`Falado na terapia: ${item.texto || 'tópico sem texto'}`}
                      className="card-terapia__circulo"
                      onClick={() => trocar(item)}
                    >
                      <img src={item.aberto ? iconeAberto : iconeConcluido} alt="" width={20} height={20} />
                    </button>
                    <button type="button" className="card-terapia__abrir" onClick={() => aoAbrir(item)}>
                      <span className="card-terapia__conteudo">
                        <span className="card-terapia__texto">{item.texto || 'Tópico sem texto'}</span>
                        <span className="card-terapia__data">| {dataCurta(item.data)}</span>
                      </span>
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Botão Novo Tópico: abre o pop-up. O tópico novo entra em Abertos, então a aba vai para lá. */}
        <button
          type="button"
          className="card-terapia__novo"
          onClick={() => {
            setAba('abertos')
            aoNovoTopico()
          }}
        >
          <img src={iconeNovoTopico} alt="" width={22} height={22} />
          <span>Novo Tópico</span>
        </button>
      </div>

      {arquivado && (
        <div className="card-terapia__aviso" role="status">
          <span>Tópico arquivado</span>
          <button type="button" className="card-terapia__desfazer" onClick={desfazer}>
            Desfazer
          </button>
        </div>
      )}
    </section>
  )
}
