// Tela de um dia: hoje, um dia passado ou um futuro (quadros "V2 TELA | Diário Leitor" e
// "V2 TELA | Diário Escritor" do Figma, e as versões "passado" e "futuro").
// Abre no modo ler. Tocar no texto ou no botão de escrever passa para o modo escrever;
// no celular, fechar o teclado volta para o modo ler.
// Em dias que não são hoje valem as regras de "Dias que não são hoje" do PRODUTO.md.
//
// A tela funciona como um app, em camadas: a página fica parada e só a área do texto rola por
// dentro. O botão do topo e o aviso do pé ficam soltos por cima do texto e nunca se mexem.
// O teclado é mais uma camada por cima de tudo: ele cobre a parte de baixo da tela, sem
// encolher nada. Só a barra de comandos acompanha o teclado, logo acima dele.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { AlternarModo, type Modo } from '../componentes/AlternarModo.tsx'
import { BarraDeComandos } from '../componentes/BarraDeComandos.tsx'
import { TituloDia } from '../componentes/TituloDia.tsx'
import { useAlturaSemTeclado, useEspacoDoTeclado } from '../componentes/useEspacoDoTeclado.ts'
import { horaAgora } from '../datas.ts'
import { escreverHumor, escreverLembrete, escreverSoHumor, escreverTerapia, inserirHora } from '../editor/comandos.ts'
import { Editor, type ControleDoEditor, type FaixaVisivel } from '../editor/Editor.tsx'
import { MARGEM_DO_CURSOR_EM_CIMA, MARGEM_DO_CURSOR_EMBAIXO } from '../editor/margens.ts'
import { useTextoDoDia } from '../editor/useTextoDoDia.ts'
import type { IrParaHora } from '../navegacao.ts'
import { parse } from '../parser/index.ts'
import './Dia.css'

// Abaixo disso (em pixels) o teclado conta como fechado; acima, como aberto.
// A folga evita confundir com a barra de endereço do navegador aparecendo e sumindo.
const TECLADO_FECHADO = 80
const TECLADO_ABERTO = 150
// Quanto tempo (em milissegundos) o teclado precisa ficar fechado para o dia voltar ao modo ler.
const ESPERA_TECLADO_FECHADO = 400

// Antes de o teclado subir pela primeira vez (sem saber a altura dele), o cursor fica nesta
// fração de cima da tela, que o teclado não cobre.
const PARTE_LIVRE_DO_TECLADO = 0.4

/** true em telas de toque (celular, tablet), onde o teclado aparece na tela. */
const ehTelaDeToque = () => window.matchMedia?.('(pointer: coarse)').matches ?? false

/**
 * Faixa da área do texto onde o cursor fica à vista: abaixo do botão do topo e acima do teclado
 * (e da barra de comandos). Antes de o teclado subir, conta com o lugar onde ele vai abrir.
 */
function faixaVisivel(
  area: HTMLElement,
  espacoDoTeclado: number,
  tecladoJaAberto: boolean,
  alturaConhecidaDoTeclado: number,
): FaixaVisivel | undefined {
  const caixa = area.getBoundingClientRect()
  if (caixa.height === 0) return undefined
  const cima = caixa.top + MARGEM_DO_CURSOR_EM_CIMA
  if (tecladoJaAberto || !ehTelaDeToque()) {
    return { cima, baixo: caixa.bottom - espacoDoTeclado - MARGEM_DO_CURSOR_EMBAIXO }
  }
  if (alturaConhecidaDoTeclado) {
    return { cima, baixo: caixa.bottom - alturaConhecidaDoTeclado - MARGEM_DO_CURSOR_EMBAIXO }
  }
  return { cima, baixo: caixa.top + caixa.height * PARTE_LIVRE_DO_TECLADO }
}

/** Quanto o texto precisa rolar para o cursor entrar na faixa visível (0 se já está nela). */
function distanciaAteAFaixa(cursor: { top: number; bottom: number }, faixa: FaixaVisivel): number {
  if (cursor.bottom > faixa.baixo) return cursor.bottom - faixa.baixo
  if (cursor.top < faixa.cima) return cursor.top - faixa.cima
  return 0
}

/**
 * true enquanto o Safari está empurrando a página inteira (para mostrar o cursor). É passageiro:
 * o app devolve a página ao lugar. Nesse meio-tempo as medidas da tela e do teclado saem erradas,
 * então nada é recalculado.
 */
const paginaEmpurrada = () => window.scrollY !== 0 || (window.visualViewport?.offsetTop ?? 0) > 1

// Altura do teclado da última vez que ele abriu. Fica fora da tela para valer em todos os dias.
const alturaConhecidaDoTeclado = { current: 0 }

/**
 * Rola a área do texto com a rolagem suave do próprio navegador: o celular a faz sem redesenhar
 * o texto a cada quadro (fica fluida), e um toque do dedo a interrompe naturalmente.
 */
function rolarSuave(area: HTMLElement, distancia: number) {
  const menosMovimento = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  if (typeof area.scrollBy === 'function') area.scrollBy({ top: distancia, behavior: menosMovimento ? 'auto' : 'smooth' })
  else area.scrollTop += distancia
}

type Props = {
  /** O dia mostrado, no formato AAAA-MM-DD. */
  data: string
  /** Hoje, no formato AAAA-MM-DD (fixado ao abrir o app). */
  hoje: string
  /** Pedido para ir até um horário (ex.: veio de um horário da lista de dias da barra lateral). */
  irParaHora?: IrParaHora
}

export function Dia({ data, hoje, irParaHora }: Props) {
  const ehHoje = data === hoje
  const diaFuturo = data > hoje
  const { texto, fase, falhouSalvar, alterar } = useTextoDoDia(data)
  const [modo, setModo] = useState<Modo>('ler')
  const editor = useRef<ControleDoEditor>(null)

  const alturaSemTeclado = useAlturaSemTeclado()
  const espacoDoTeclado = useEspacoDoTeclado()
  const tecladoAberto = espacoDoTeclado > TECLADO_ABERTO

  // Se o teclado abriu no modo escrever e depois desceu, a barra de comandos some na hora,
  // sem esperar o modo ler (senão ela fica parada no meio da tela por um instante).
  const [tecladoAbriuNaEscrita, setTecladoAbriuNaEscrita] = useState(false)
  if (modo === 'escrever' && tecladoAberto && !tecladoAbriuNaEscrita) setTecladoAbriuNaEscrita(true)
  if (modo === 'ler' && tecladoAbriuNaEscrita) setTecladoAbriuNaEscrita(false)
  const tecladoDesceu = tecladoAbriuNaEscrita && espacoDoTeclado < TECLADO_FECHADO

  // O teclado desce porque o texto perdeu o foco (tocar fora, no ✓ do teclado ou no botão Ler).
  // O app sabe disso na hora, mas o navegador só avisa que o teclado desceu no fim da descida.
  // Então, assim que o texto perde o foco, a barra já começa a descer junto com o teclado e some
  // atrás dele, em vez de ficar parada e sumir de repente no fim.
  const [textoSemFoco, setTextoSemFoco] = useState(false)
  const barraSaindo = espacoDoTeclado > TECLADO_FECHADO && (modo === 'ler' || textoSemFoco)
  const mostrarBarra = (modo === 'escrever' && !tecladoDesceu) || barraSaindo

  // No celular, quando o teclado desce, o dia volta para o modo ler.
  const tecladoEstavaAberto = useRef(false)
  useEffect(() => {
    if (espacoDoTeclado > TECLADO_ABERTO) {
      tecladoEstavaAberto.current = true
      return
    }
    if (espacoDoTeclado >= TECLADO_FECHADO || !tecladoEstavaAberto.current) return
    // Espera um pouco antes de trocar: se o teclado só piscou (ex.: um toque num botão), ele volta
    // antes disso, e este efeito é cancelado sem mudar de modo.
    const espera = window.setTimeout(() => {
      tecladoEstavaAberto.current = false
      editor.current?.ler()
    }, ESPERA_TECLADO_FECHADO)
    return () => window.clearTimeout(espera)
  }, [espacoDoTeclado])

  // A altura do teclado, guardada da última vez que ele abriu (em qualquer dia): assim, ao entrar
  // de novo no modo escrever, o app já sabe onde ele vai cobrir a tela.
  useEffect(() => {
    if (tecladoAberto && !paginaEmpurrada()) alturaConhecidaDoTeclado.current = espacoDoTeclado
  }, [tecladoAberto, espacoDoTeclado])

  // No modo escrever, o cursor fica sempre à vista, acima do teclado. Ele já nasce à vista: pelo
  // botão do topo, numa linha dentro da faixa visível; ao tocar numa linha que o teclado vai
  // cobrir, o texto pula até ela no próprio toque (veja cursorAVistaAntesDoTeclado). Se, com o
  // teclado já aberto, o cursor ainda ficar atrás dele ou da barra, o texto rola suavemente.
  const rolagem = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const area = rolagem.current
    // Quando o teclado desce, o dia está voltando para o modo ler: nada rola.
    if (!area || modo !== 'escrever' || tecladoDesceu) return
    // Durante um empurrão do Safari, as medidas saem erradas: espera a página voltar ao lugar.
    if (paginaEmpurrada()) return
    const cursor = editor.current?.posicaoDoCursor()
    const faixa = faixaVisivel(area, espacoDoTeclado, tecladoAbriuNaEscrita, alturaConhecidaDoTeclado.current)
    if (!cursor || !faixa) return
    const distancia = distanciaAteAFaixa(cursor, faixa)
    if (Math.abs(distancia) >= 1) rolarSuave(area, distancia)
  }, [espacoDoTeclado, modo, tecladoAbriuNaEscrita, tecladoDesceu])

  // Pedido para ir até um horário (veio da lista de dias): o texto vai até aquele momento,
  // uma vez por pedido.
  const ultimoPedidoDeHora = useRef<IrParaHora | undefined>(undefined)
  useEffect(() => {
    if (fase !== 'pronto' || !irParaHora || ultimoPedidoDeHora.current === irParaHora) return
    const linha =
      irParaHora.linha ?? parse(texto, { diaFuturo }).blocos.find((b) => b.hora === irParaHora.hora)?.linhaInicial
    if (linha === undefined) return
    // Espera o editor aparecer na tela para medir onde fica a linha.
    const quadro = requestAnimationFrame(() => {
      ultimoPedidoDeHora.current = irParaHora
      const area = rolagem.current
      const topo = editor.current?.topoDaLinha(linha)
      if (!area || topo == null) return
      area.scrollTop += topo - (area.getBoundingClientRect().top + MARGEM_DO_CURSOR_EM_CIMA)
    })
    return () => cancelAnimationFrame(quadro)
  }, [fase, irParaHora, texto, diaFuturo])

  // O Safari às vezes ainda tenta deslizar a página parada para mostrar o cursor; aqui ela volta ao lugar.
  useEffect(() => {
    const vv = window.visualViewport
    const voltarAoLugar = () => {
      if (window.scrollY !== 0) window.scrollTo(0, 0)
    }
    vv?.addEventListener('scroll', voltarAoLugar)
    window.addEventListener('scroll', voltarAoLugar)
    return () => {
      vv?.removeEventListener('scroll', voltarAoLugar)
      window.removeEventListener('scroll', voltarAoLugar)
    }
  }, [])

  /**
   * Chamado no próprio toque que passa para o modo escrever, com o cursor já no lugar e logo antes
   * de o teclado começar a subir. Se o cursor ficou onde o teclado vai cobrir, o texto pula na hora
   * até ele ficar à vista: assim o Safari não precisa empurrar a página (o que dava o sobe e desce).
   * É um pulo, e não uma rolagem suave, porque a rolagem suave não chega a tempo: o teclado sobe
   * antes e o Safari empurra a página mesmo assim. No computador não há teclado na tela, e a
   * rolagem suave do efeito acima basta.
   */
  function cursorAVistaAntesDoTeclado() {
    if (!ehTelaDeToque()) return
    const area = rolagem.current
    const cursor = editor.current?.posicaoDoCursor()
    const faixa = area ? faixaVisivel(area, espacoDoTeclado, false, alturaConhecidaDoTeclado.current) : undefined
    if (!area || !cursor || !faixa) return
    const distancia = distanciaAteAFaixa(cursor, faixa)
    if (Math.abs(distancia) >= 1) area.scrollTop += distancia
  }

  function escolherModo(novo: Modo) {
    if (novo !== 'escrever') {
      editor.current?.ler()
      return
    }
    // Pelo botão do topo, o cursor nasce dentro da parte visível acima do teclado: nada rola.
    const area = rolagem.current
    const faixa = area ? faixaVisivel(area, espacoDoTeclado, false, alturaConhecidaDoTeclado.current) : undefined
    editor.current?.escrever(faixa)
  }

  return (
    <main
      className={`dia dia--${modo}`}
      onFocus={(e) => e.target.classList.contains('cm-content') && setTextoSemFoco(false)}
      onBlur={(e) => e.target.classList.contains('cm-content') && setTextoSemFoco(true)}
      style={
        {
          '--altura-sem-teclado': alturaSemTeclado ? `${alturaSemTeclado}px` : undefined,
        } as CSSProperties
      }
    >
      <div className="dia__rolagem" ref={rolagem}>
        <div className="dia__coluna">
          <TituloDia data={data} hoje={hoje} />

          {fase === 'pronto' && (
            <Editor
              ref={editor}
              texto={texto}
              aoMudar={alterar}
              modo={modo}
              aoMudarModo={setModo}
              antesDoFoco={cursorAVistaAntesDoTeclado}
              ehHoje={ehHoje}
              diaFuturo={diaFuturo}
            />
          )}

          {fase === 'erro-leitura' && (
            <p className="dia__aviso" role="alert">
              Não foi possível abrir o texto deste dia. Para não apagar nada, a escrita fica bloqueada. Tente recarregar a
              página.
            </p>
          )}

          {falhouSalvar && (
            <p className="dia__aviso" role="alert">
              Não foi possível salvar. O texto continua aqui na tela; o app tenta de novo na próxima alteração.
            </p>
          )}
        </div>
      </div>

      {/* Preso no pé da tela, como o botão do topo. No modo escrever, o teclado cobre ele.
          Provisório até a tela Sobre (tarefa 8.2). */}
      <p className="dia__privacidade">Seus textos ficam só neste aparelho, sem criptografia.</p>

      {/* Fica por cima da área que rola: o texto passa por baixo do botão. */}
      <header className="dia__topo">
        {fase === 'pronto' && <AlternarModo modo={modo} aoEscolher={escolherModo} />}
      </header>

      {/* Hoje: hora, humor, terapia e lembrete. Em dias passados, humor e terapia; em dias futuros, só
          o de lembrete (veja "Dias que não são hoje" no PRODUTO.md). */}
      {fase === 'pronto' && mostrarBarra && (
        <BarraDeComandos
          tecladoAberto={tecladoAberto}
          mostrarHora={ehHoje}
          mostrarHumor={!diaFuturo}
          mostrarTerapia={!diaFuturo}
          mostrarLembrete={ehHoje || diaFuturo}
          aoEscreverTerapia={() => editor.current?.editar((t, cursor) => escreverTerapia(t, cursor))}
          aoEscreverLembrete={() => editor.current?.editar((t, cursor) => escreverLembrete(t, cursor))}
          espacoDoTeclado={espacoDoTeclado}
          saindo={barraSaindo}
          aoInserirHora={() => editor.current?.editar((t, cursor) => inserirHora(t, cursor, horaAgora()))}
          aoEscolherHumor={(n) =>
            editor.current?.editar((t, cursor) =>
              // Hoje, o humor ganha a hora atual; em dias passados, o botão escreve só humor/N.
              ehHoje ? escreverHumor(t, cursor, n, horaAgora()) : escreverSoHumor(t, cursor, n),
            )
          }
          aoTocar={() => editor.current?.focar()}
        />
      )}
    </main>
  )
}
