// Regras determinísticas (sem IA): progressão, recorde estimado, recuperação, prontidão e resumo.
// São convenções gerais de treino (dupla progressão, fórmula de Epley), não regras tiradas dos artigos do Projeto.
import { MUSCULOS } from './dados'

const num = (v) => (Number.isFinite(+v) ? +v : 0)
const diasEntre = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000)
const comCarga = (item) => (item.series || []).filter((s) => num(s.carga) > 0 && num(s.reps) > 0)

// 1RM estimado (Epley). Acima de 12 repetições a estimativa perde confiança, então não conta.
export const est1RM = (carga, reps) => (num(carga) > 0 && num(reps) >= 1 && num(reps) <= 12 ? +(num(carga) * (1 + num(reps) / 30)).toFixed(1) : 0)

// Evolução do 1RM estimado de um exercício: [{data, valor}] em ordem cronológica.
export function evolucao(historico, nome) {
  return historico
    .filter((t) => t.itens.some((i) => i.nome === nome))
    .sort((a, b) => a.data.localeCompare(b.data) || a.id - b.id)
    .map((t) => ({
      data: t.data,
      valor: Math.max(0, ...t.itens.filter((i) => i.nome === nome).flatMap((i) => comCarga(i).map((s) => est1RM(s.carga, s.reps)))),
    }))
    .filter((p) => p.valor > 0)
}

// Faixa de repetições a partir da meta do plano ("3 × 8-12", "3 × 10"). Sem meta: 8 a 12.
export function faixa(alvo = '') {
  const m = String(alvo).match(/(\d+)\s*[×x]\s*(\d+)(?:\s*[-–]\s*(\d+))?/)
  if (!m) return [8, 12]
  const a = +m[2], b = m[3] ? +m[3] : null
  return b ? [Math.min(a, b), Math.max(a, b)] : [Math.max(5, a - 2), a]
}

// Rampa de aquecimento a partir da carga de trabalho (arredonda para 0,5 kg; abaixo de 20 kg o aquecimento é só leve).
export function aquecimento(carga) {
  const c = num(carga)
  if (c <= 0) return []
  const r = (x) => Math.max(0.5, Math.round((c * x) / 0.5) * 0.5)
  return c < 20 ? [{ carga: r(0.5), reps: 8 }, { carga: r(0.75), reps: 4 }]
    : [{ carga: r(0.4), reps: 8 }, { carga: r(0.6), reps: 5 }, { carga: r(0.8), reps: 3 }]
}

// Dupla progressão: sobe repetições até o topo da faixa; com todas as séries no topo, sobe a carga.
export function sugestao(historico, nome, alvo) {
  const ult = [...historico].sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id)
    .map((t) => ({ t, item: t.itens.find((i) => i.nome === nome && comCarga(i).length) })).find((x) => x.item)
  if (!ult) return null
  const [lo, hi] = faixa(alvo)
  const sets = comCarga(ult.item)
  const carga = Math.max(...sets.map((s) => num(s.carga)))
  const nivel = sets.filter((s) => num(s.carga) === carga)
  const reps = Math.min(...nivel.map((s) => num(s.reps)))
  const esforco = Math.max(0, ...nivel.map((s) => num(s.esforco)))
  const base = { data: ult.t.data }
  if (ult.t.dor) return { ...base, carga, reps: Math.max(reps, lo), motivo: 'Houve dor no último treino: mantenha a carga e confira a execução.' }
  const semFolga = nivel.every((x) => x.rir !== '' && x.rir != null && num(x.rir) === 0)
  if (esforco >= 9.5 || semFolga) return { ...base, carga, reps, motivo: 'Esforço máximo da última vez: repita antes de subir.' }
  const folga = Math.min(...nivel.map((x) => (x.rir === '' || x.rir == null ? Infinity : num(x.rir))))
  if (folga >= 3 && reps < hi) return { ...base, carga, reps: Math.min(hi, reps + 2), motivo: `Sobraram ${folga}+ repetições (RIR): tente ${Math.min(hi, reps + 2)} repetições.` }
  if (reps >= hi) {
    const passo = carga < 20 ? 1 : carga < 60 ? 2.5 : 5
    return { ...base, carga: carga + passo, reps: lo, motivo: `Você fechou ${hi} repetições em todas as séries: suba a carga e volte para ${lo}.` }
  }
  return { ...base, carga, reps: Math.min(hi, reps + 1), motivo: `Mantenha a carga e tente ${Math.min(hi, reps + 1)} repetições (faixa ${lo}–${hi}).` }
}

// Recuperação por músculo (0–100%): cada série conta para o músculo principal (peso 1) e os
// secundários (0,5) e some em 4 dias. Corrida e bicicleta pesam nas pernas. É uma estimativa.
const PERNAS = ['quadriceps', 'hamstrings', 'calves', 'glutes']
export function recuperacao(historico, catalogo, hoje, traducoes = {}) {
  const porNome = new Map()
  for (const e of catalogo) { porNome.set(e.name, e); if (traducoes[e.id]?.nome) porNome.set(traducoes[e.id].nome, e) }
  const carga = Object.fromEntries(Object.keys(MUSCULOS).map((m) => [m, 0]))
  for (const t of historico) {
    const d = diasEntre(t.data, hoje)
    if (d < 0 || d >= 4) continue
    const f = 1 - d / 4
    for (const item of t.itens) {
      if (item.tipo === 'forca') {
        const e = porNome.get(item.nome)
        const n = (item.series || []).filter((s) => num(s.reps) > 0 || num(s.carga) > 0).length
        if (!e || !n) continue
        e.primaryMuscles.forEach((m) => { carga[m] += n * f })
        e.secondaryMuscles.forEach((m) => { carga[m] += n * f * 0.5 })
      } else if (item.ativ === 'corrida' || item.ativ === 'bicicleta') {
        const eq = Math.min(6, num(item.series?.[0]?.min) / 10)
        PERNAS.forEach((m) => { carga[m] += eq * f })
      }
    }
  }
  return Object.fromEntries(Object.entries(carga).map(([m, c]) => [m, Math.max(0, Math.round(100 - Math.min(100, c * 12.5)))]))
}

// Prontidão: sono, energia e dor muscular de 1 a 5 (5 = melhor). Sinais de alerta cancelam o treino.
export function prontidao({ sono, energia, dor, alerta }) {
  if (alerta) return { nivel: 'parar', texto: 'Dor no peito, tontura ou falta de ar fora do normal: não treine hoje e procure atendimento médico.' }
  const media = (num(sono) + num(energia) + num(dor)) / 3
  if (num(sono) <= 2 || num(energia) <= 2 || media < 2.7) return { nivel: 'baixa', texto: 'Prontidão baixa: reduzi 1 série por exercício. Mantenha a técnica e pare com 3 ou mais repetições sobrando.' }
  if (media >= 4) return { nivel: 'alta', texto: 'Prontidão boa: siga o plano e use a progressão sugerida.' }
  return { nivel: 'normal', texto: 'Prontidão normal: siga o plano.' }
}

// Texto para colar em qualquer chat de IA (nada é enviado automaticamente).
export function resumoParaIA({ perfil, historico, rec, nomeMusculo = (m) => MUSCULOS[m] }) {
  const sessoes = [...historico].sort((a, b) => b.data.localeCompare(a.data)).slice(0, 10)
  const linhas = sessoes.map((t) => `- ${t.data}${t.dor ? ` (dor: ${t.dor})` : ''}: ` + t.itens.map((i) => {
    const s = i.series || []
    return i.tipo === 'forca'
      ? `${i.nome} ${s.filter((x) => x.reps).map((x) => `${x.carga || 0}kg×${x.reps}`).join(', ')}`
      : `${i.nome}${i.papel ? ` [${i.papel}]` : ''} ${s[0]?.min || '?'}min${s[0]?.km ? ` ${s[0].km}km` : ''}${s[0]?.fc ? ` FC${s[0].fc}` : ''}`
  }).join('; '))
  const cansados = Object.entries(rec).filter(([, p]) => p < 60).map(([m, p]) => `${nomeMusculo(m)} ${p}%`)
  return [
    'Você é um preparador físico. Analise meu histórico e sugira o próximo treino e ajustes. Se houver dor ou sinal de alerta, priorize segurança.',
    perfil ? `Perfil: ${[perfil.idade && `${perfil.idade} anos`, perfil.experiencia, perfil.objetivos?.join(', '), perfil.dias?.join('/')].filter(Boolean).join('; ')}` : '',
    cansados.length ? `Músculos ainda em recuperação: ${cansados.join(', ')}` : '',
    'Últimos treinos:',
    ...(linhas.length ? linhas : ['(nenhum)']),
  ].filter(Boolean).join('\n')
}
