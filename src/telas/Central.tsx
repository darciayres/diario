// Centralizadora (Figma: "V2 TELA | Centralizadora"), aberta pelo botão Central da barra lateral.
// No MVP, sem as Estatísticas: o card Calendário em cima, o botão Novo Lembrete logo abaixo dele
// e o card Tópicos de terapia embaixo (regra do PRODUTO.md).
//
// Lê todos os dias do aparelho uma vez: os tópicos e o calendário saem desses textos. Marcar um
// tópico troca a letra do comando no texto do dia e salva na hora.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { carregarDia, carregarTodosOsDias, salvarDia } from '../armazenamento/dia.ts'
import iconeNovoLembrete from '../assets/icones/event.svg'
import { CardCalendario } from '../componentes/CardCalendario.tsx'
import { CardTerapia } from '../componentes/CardTerapia.tsx'
import { PopUpTerapia } from '../componentes/PopUpTerapia.tsx'
import { horaAgora } from '../datas.ts'
import { resumoDoTexto, type ResumoDoDia } from '../resumoDoDia.ts'
import {
  textoComTopicoNovo,
  textoComTopicoTrocado,
  topicosDeTodosOsDias,
  topicosDoDia,
  type ItemDaLista,
} from '../terapia/topicos.ts'
import './Central.css'

type Props = {
  /** Hoje, no formato AAAA-MM-DD. */
  hoje: string
  /** Abre o dia (AAAA-MM-DD); com `linha`, já na linha onde o tópico começa. */
  aoAbrirDia: (data: string, linha?: number) => void
  /** Abre o pop-up "Novo lembrete" (quem cuida dele é o App, porque a barra lateral também o abre). */
  aoNovoLembrete?: () => void
}

const ERRO_DE_LEITURA = 'Não foi possível ler os dias deste aparelho. Tente recarregar a página.'
const ERRO_AO_SALVAR = 'Não foi possível salvar. Tente de novo.'

export function Central({ hoje, aoAbrirDia, aoNovoLembrete }: Props) {
  // O texto de cada dia guardado no aparelho (null enquanto lê).
  const [textos, setTextos] = useState<Record<string, string> | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [popUpAberto, setPopUpAberto] = useState(false)
  // As trocas entram numa fila, para duas trocas no mesmo dia nunca salvarem uma por cima da outra.
  const fila = useRef<Promise<unknown>>(Promise.resolve())

  const itens = useMemo(
    () =>
      textos
        ? topicosDeTodosOsDias(
            Object.entries(textos).map(([data, texto]) => ({ data, texto })),
            hoje,
          )
        : null,
    [textos, hoje],
  )
  const resumos = useMemo(() => {
    const porDia: Record<string, ResumoDoDia> = {}
    for (const [data, texto] of Object.entries(textos ?? {})) porDia[data] = resumoDoTexto(texto, data > hoje)
    return porDia
  }, [textos, hoje])

  const lerTudo = useCallback(async () => {
    try {
      const dias = await carregarTodosOsDias()
      setTextos(Object.fromEntries(dias.map((d) => [d.data, d.texto])))
    } catch {
      setErro(ERRO_DE_LEITURA)
    }
  }, [])

  // Ler do aparelho é assíncrono: os cards se completam depois, como o texto de um dia.
  useEffect(() => {
    let cancelado = false
    carregarTodosOsDias().then(
      (dias) => !cancelado && setTextos(Object.fromEntries(dias.map((d) => [d.data, d.texto]))),
      () => !cancelado && setErro(ERRO_DE_LEITURA),
    )
    return () => {
      cancelado = true
    }
  }, [])

  /** Salva o texto novo de um dia e atualiza os cards. Devolve false se não deu. */
  async function guardar(data: string, texto: string): Promise<boolean> {
    if (!(await salvarDia(data, texto))) {
      setErro(ERRO_AO_SALVAR)
      return false
    }
    setErro(null)
    setTextos((atuais) => ({ ...atuais, [data]: texto }))
    return true
  }

  function naFila<T>(tarefa: () => Promise<T>, seDerErro: T): Promise<T> {
    const vez = fila.current.then(tarefa).catch(() => {
      setErro(ERRO_AO_SALVAR)
      return seDerErro
    })
    fila.current = vez
    return vez
  }

  function trocar(item: ItemDaLista): Promise<ItemDaLista | null> {
    return naFila(async () => {
      const novo = textoComTopicoTrocado(await carregarDia(item.data), item.inicioDoComando)
      // O texto mudou desde que a lista foi lida: lê tudo de novo.
      if (novo === null) {
        await lerTudo()
        return null
      }
      if (!(await guardar(item.data, novo))) return null
      return topicosDoDia(item.data, novo, hoje).find((i) => i.inicioDoComando === item.inicioDoComando) ?? null
    }, null)
  }

  /** Pop-up "Tópico de terapia": acrescenta o tópico no fim do texto de hoje, com a hora atual. */
  function salvarTopicoNovo(topico: string, humor: number | null): Promise<boolean> {
    return naFila(async () => {
      const novo = textoComTopicoNovo(await carregarDia(hoje), topico, humor, horaAgora())
      return novo !== null && (await guardar(hoje, novo))
    }, false)
  }

  return (
    <main className="central">
      <div className="central__rolagem">
        <div className="central__coluna">
          <h1 className="central__titulo-escondido">Central</h1>
          {erro && (
            <p className="central__aviso" role="alert">
              {erro}
            </p>
          )}
          <div className="central__calendario">
            <CardCalendario hoje={hoje} resumos={resumos} aoAbrirDia={(data) => aoAbrirDia(data)} />
            <button type="button" className="central__novo-lembrete" onClick={aoNovoLembrete}>
              <img src={iconeNovoLembrete} alt="" width={22} height={22} />
              <span>Novo Lembrete</span>
            </button>
          </div>
          <CardTerapia
            itens={itens}
            aoTrocar={trocar}
            aoAbrir={(item) => aoAbrirDia(item.data, item.linha)}
            aoNovoTopico={() => setPopUpAberto(true)}
          />
        </div>
      </div>
      {popUpAberto && <PopUpTerapia aoSalvar={salvarTopicoNovo} aoFechar={() => setPopUpAberto(false)} />}
    </main>
  )
}
