// O app: a tela do dia aberto (ou a Centralizadora) e, por cima, a barra lateral, que troca de tela.
// O pop-up "Novo lembrete" fica aqui, porque abre tanto pela Centralizadora quanto pela barra lateral.
import { useState } from 'react'
import { carregarDia, pedirParaSalvarAgora, salvarDia } from './armazenamento/dia.ts'
import { BarraLateral } from './componentes/BarraLateral.tsx'
import { PopUpLembrete } from './componentes/PopUpLembrete.tsx'
import { dataDeHoje } from './datas.ts'
import { textoComLembreteNovo } from './lembrete/lembretes.ts'
import { useDiaAberto } from './navegacao.ts'
import { Central } from './telas/Central.tsx'
import { Dia } from './telas/Dia.tsx'

function App() {
  // Hoje é fixado ao abrir o app: se passar da meia-noite com o app aberto,
  // o texto continua indo para o dia em que a pessoa começou a escrever.
  const [hoje] = useState(() => dataDeHoje())
  const { dia, central, irParaHora, abrirDia, abrirCentral } = useDiaAberto(hoje)
  const [barraLateralAberta, setBarraLateralAberta] = useState(false)
  const [novoLembreteAberto, setNovoLembreteAberto] = useState(false)
  // Muda quando o pop-up escreve num dia: a tela aberta lê os textos de novo.
  const [versao, setVersao] = useState(0)

  function abrirNovoLembrete() {
    setBarraLateralAberta(false)
    setNovoLembreteAberto(true)
  }

  /** Pop-up "Novo lembrete": escreve o lembrete no topo do dia escolhido. */
  async function salvarLembrete(lembrete: { data: string; titulo: string; hora: string | null; nota: string }) {
    // A tela do dia salva antes o que ainda não salvou; a leitura abaixo espera essa gravação.
    pedirParaSalvarAgora()
    try {
      const novo = textoComLembreteNovo(await carregarDia(lembrete.data), lembrete.titulo, lembrete.nota, lembrete.hora)
      if (novo === null || !(await salvarDia(lembrete.data, novo))) return false
    } catch {
      return false
    }
    setVersao((v) => v + 1)
    return true
  }

  return (
    <>
      {central ? (
        <Central
          key={versao}
          hoje={hoje}
          aoAbrirDia={(data, linha) => abrirDia(data, undefined, linha)}
          aoNovoLembrete={abrirNovoLembrete}
        />
      ) : (
        // Uma tela nova para cada dia (a de antes salva o texto ao sair).
        <Dia key={`${dia}-${versao}`} data={dia} hoje={hoje} irParaHora={irParaHora} />
      )}
      <BarraLateral
        aberta={barraLateralAberta}
        aoAbrir={() => setBarraLateralAberta(true)}
        aoFechar={() => setBarraLateralAberta(false)}
        hoje={hoje}
        diaAberto={dia}
        aoAbrirDia={(data, hora) => {
          setBarraLateralAberta(false)
          abrirDia(data, hora)
        }}
        naCentral={central}
        aoAbrirCentral={() => {
          setBarraLateralAberta(false)
          abrirCentral()
        }}
        aoVoltarAoDiario={() => {
          setBarraLateralAberta(false)
          abrirDia(dia)
        }}
        aoNovoLembrete={abrirNovoLembrete}
      />
      {novoLembreteAberto && (
        <PopUpLembrete
          dataInicial={central ? hoje : dia}
          aoSalvar={salvarLembrete}
          aoFechar={() => setNovoLembreteAberto(false)}
        />
      )}
    </>
  )
}

export default App
