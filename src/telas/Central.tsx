// Centralizadora (Figma: "V2 TELA | Centralizadora"), aberta pelo botão Central da barra lateral.
// No MVP, por enquanto, só com o card Tópicos de terapia (tarefa 5.4); o card Calendário, a ordem
// dos cards e o botão Novo Lembrete chegam na tarefa 6.5.
//
// Lê todos os dias do aparelho para juntar os tópicos. Marcar um tópico troca a letra do comando
// no texto do dia e salva na hora.
import { useCallback, useEffect, useRef, useState } from 'react'
import { carregarDia, carregarTodosOsDias, salvarDia } from '../armazenamento/dia.ts'
import { CardTerapia } from '../componentes/CardTerapia.tsx'
import { PopUpTerapia } from '../componentes/PopUpTerapia.tsx'
import { horaAgora } from '../datas.ts'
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
  /** Abre o dia (AAAA-MM-DD) na linha onde o tópico começa. */
  aoAbrirDia: (data: string, linha: number) => void
}

export function Central({ hoje, aoAbrirDia }: Props) {
  const [itens, setItens] = useState<ItemDaLista[] | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [popUpAberto, setPopUpAberto] = useState(false)
  // As trocas entram numa fila, para duas trocas no mesmo dia nunca salvarem uma por cima da outra.
  const fila = useRef<Promise<unknown>>(Promise.resolve())

  const lerTudo = useCallback(async () => {
    try {
      setItens(topicosDeTodosOsDias(await carregarTodosOsDias(), hoje))
    } catch {
      setErro('Não foi possível ler os tópicos deste aparelho. Tente recarregar a página.')
    }
  }, [hoje])

  // Ler do aparelho é assíncrono: a lista chega depois, como acontece com o texto de um dia.
  useEffect(() => {
    let cancelado = false
    carregarTodosOsDias().then(
      (dias) => !cancelado && setItens(topicosDeTodosOsDias(dias, hoje)),
      () => !cancelado && setErro('Não foi possível ler os tópicos deste aparelho. Tente recarregar a página.'),
    )
    return () => {
      cancelado = true
    }
  }, [hoje])

  function trocar(item: ItemDaLista): Promise<ItemDaLista | null> {
    const vez = fila.current.then(async () => {
      try {
        const texto = await carregarDia(item.data)
        const novo = textoComTopicoTrocado(texto, item.inicioDoComando)
        // O texto mudou desde que a lista foi lida: lê tudo de novo.
        if (novo === null) {
          await lerTudo()
          return null
        }
        if (!(await salvarDia(item.data, novo))) {
          setErro('Não foi possível salvar. Tente de novo.')
          return null
        }
        setErro(null)
        const doDia = topicosDoDia(item.data, novo, hoje)
        setItens((atuais) => {
          if (!atuais) return atuais
          // Troca os tópicos desse dia, no mesmo lugar da lista (que já está do mais novo para o mais antigo).
          const antes = atuais.filter((i) => i.data > item.data)
          const depois = atuais.filter((i) => i.data < item.data)
          return [...antes, ...doDia, ...depois]
        })
        return doDia.find((i) => i.inicioDoComando === item.inicioDoComando) ?? null
      } catch {
        setErro('Não foi possível salvar. Tente de novo.')
        return null
      }
    })
    fila.current = vez
    return vez
  }

  /** Pop-up "Tópico de terapia": acrescenta o tópico no fim do texto de hoje, com a hora atual. */
  function salvarTopicoNovo(topico: string, humor: number | null): Promise<boolean> {
    const vez = fila.current.then(async () => {
      try {
        const novo = textoComTopicoNovo(await carregarDia(hoje), topico, humor, horaAgora())
        if (novo === null) return false
        if (!(await salvarDia(hoje, novo))) {
          setErro('Não foi possível salvar. Tente de novo.')
          return false
        }
        setErro(null)
        const deHoje = topicosDoDia(hoje, novo, hoje)
        setItens((atuais) => (atuais ? [...deHoje, ...atuais.filter((i) => i.data !== hoje)] : atuais))
        return true
      } catch {
        setErro('Não foi possível salvar. Tente de novo.')
        return false
      }
    })
    fila.current = vez
    return vez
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
