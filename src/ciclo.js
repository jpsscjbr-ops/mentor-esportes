// Periodização simples por semanas até a data-alvo (convenção geral de treinamento,
// não vem das fichas dos artigos).
export const FASES = [
  ['Base', 'volume gradual, intensidade baixa a moderada, técnica'],
  ['Construção', 'mais volume e trabalho de limiar e força'],
  ['Específica', 'treinos parecidos com a prova ou o jogo'],
  ['Polimento', 'reduzir bastante o volume, mantendo um pouco de intensidade'],
  ['Semana da prova', 'treinos curtos e leves, chegar descansado'],
]

export function ciclo(hoje, dataAlvo) {
  const dias = Math.round((Date.parse(dataAlvo) - Date.parse(hoje)) / 86400000)
  if (!(dias >= 0)) return null
  const semanas = Math.max(1, Math.ceil(dias / 7))
  const i = semanas === 1 ? 4 : semanas === 2 ? 3 : semanas <= 6 ? 2 : semanas <= 12 ? 1 : 0
  return { semanas, fase: FASES[i][0], foco: FASES[i][1], leve: i < 3 && semanas % 4 === 0 }
}
