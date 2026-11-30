// O que a faixa da semana e o calendário mostram de um dia: os humores, na ordem do texto (até 3
// pontinhos e um "+" se houver mais), e se o dia tem lembrete (a marca no canto).
import { parse } from './parser/index.ts'

/** Quantos pontinhos de humor aparecem antes do "+". */
export const MAXIMO_DE_PONTINHOS = 3

export type ResumoDoDia = { humores: number[]; lembrete: boolean }

/** Os humores do texto de um dia, na ordem em que aparecem (dia futuro não tem humor), e se ele tem lembrete. */
export function resumoDoTexto(texto: string, diaFuturo: boolean): ResumoDoDia {
  const dia = parse(texto, { diaFuturo })
  return {
    humores: dia.blocos.flatMap((bloco) => (bloco.humor !== null ? [bloco.humor] : [])),
    lembrete: dia.lembretes.length > 0,
  }
}
