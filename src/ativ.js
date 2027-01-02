// Tipos de atividade, cálculos de ritmo e conversão de blocos de uma sessão.
export const hoje = () => new Date().toLocaleDateString('sv')
export const dataBR = (d) => d.split('-').reverse().join('/')
export const num = (v) => (v === '' || v === undefined || v === null ? NaN : +String(v).replace(',', '.'))
export const PAPEIS = ['Aquecimento', 'Principal', 'Volta à calma']
const FC = [['fc', 'FC média (bpm)', 30, 230], ['fcmax', 'FC máxima (bpm)', 30, 240]]
const KCAL = ['kcal', 'Calorias ativas (kcal)', 0, 5000]

// Todos os campos, exceto a duração, são opcionais (dados do relógio / Samsung Health).
export const TIPOS = {
  corrida: {
    nome: 'Corrida de rua', dist: 'km', ritmo: 'km',
    subtipos: ['Leve', 'Longo', 'Intervalado', 'Ritmo/limiar', 'Prova', 'Teste'],
    extras: [...FC, ['cad', 'Cadência (passos/min)', 0, 260], ['elev', 'Ganho de elevação (m)', 0, 5000], KCAL],
    ver: [
      'Ritmo e FC juntos: no mesmo ritmo, FC mais alta que o habitual sugere cansaço, calor ou pouco descanso.',
      'Em treino leve, o esforço deve ficar baixo e dar para conversar; esforço alto num treino leve é sinal de ritmo forte demais.',
      'Compare os km da semana com os da anterior e aumente aos poucos.',
      'Mudança brusca de cadência ao longo do treino pode indicar fadiga.',
      'Dor que piora ou muda o jeito de correr: anote e reduza a carga.',
    ],
  },
  caminhada: {
    nome: 'Caminhada', dist: 'km', ritmo: 'km',
    subtipos: ['Leve', 'Rápida', 'Com subidas'],
    extras: [...FC, ['passos', 'Passos', 0, 100000], ['elev', 'Ganho de elevação (m)', 0, 5000], KCAL],
    ver: [
      'Ritmo, FC média e esforço: a caminhada costuma ficar de leve a moderada.',
      'Subidas elevam a FC sem mudar o ritmo; olhe o ganho de elevação junto.',
      'Como aquecimento ou volta à calma, a FC deve subir e descer de forma gradual.',
    ],
  },
  cardio: {
    nome: 'Cardio (aparelho)', ask: 'Aparelho', dist: 'km', velocidade: true,
    subtipos: ['Leve', 'Moderado', 'Intervalado'],
    extras: [...FC, ['inclin', 'Inclinação (%)', 0, 40], KCAL],
    ver: [
      'Depois da musculação, o cardio costuma ficar leve a moderado; compare esforço e FC entre os dias.',
      'Distância e calorias de aparelho são estimativas; use esforço e FC para comparar.',
    ],
  },
  bicicleta: {
    nome: 'Bicicleta', dist: 'km', velocidade: true,
    subtipos: ['Leve', 'Longo', 'Intervalado', 'Ergométrica'],
    extras: [...FC, ['cad', 'Cadência (rpm, se tiver sensor)', 0, 200], ['elev', 'Ganho de elevação (m)', 0, 5000], KCAL],
    ver: [
      'Velocidade média depende de vento e relevo; compare com FC e esforço.',
      'Ergométrica: sem GPS, a distância é estimada pelo aparelho.',
    ],
  },
  natacao: {
    nome: 'Natação', metros: true, ritmo: '100m',
    subtipos: ['Técnica', 'Contínua', 'Intervalada'],
    extras: [['piscina', 'Piscina (m)', 10, 100], ...FC, KCAL],
    ver: [
      'Tempo por 100 m mostra a evolução; compare no mesmo tipo de treino.',
      'A FC medida na água pode ser menos confiável.',
    ],
  },
  esporte: {
    nome: 'Esporte / jogo', ask: 'Modalidade',
    subtipos: ['Treino', 'Jogo', 'Pelada'],
    extras: [...FC, ['elev', 'Distância percorrida (km), se o relógio mostrar', 0, 60], KCAL],
    ver: [
      'Esforço percebido e duração mostram a carga do dia, mesmo sem distância.',
      'Registrar os jogos permite ao plano evitar pernas pesadas na véspera.',
    ],
  },
  outro: {
    nome: 'Outra atividade', ask: 'Qual atividade?', subtipos: [],
    extras: [...FC, KCAL],
    ver: ['Anote duração, esforço e FC para o plano considerar a carga.'],
  },
}

// Aceita minutos (45), mm:ss (32:15) ou h:mm:ss (1:05:30), como o relógio mostra.
export function dur(texto) {
  const p = String(texto).trim().split(':').map(num)
  if (!p.length || p.some((x) => !(x >= 0))) return NaN
  if (p.length === 1) return p[0]
  if (p.length === 2) return p[0] + p[1] / 60
  if (p.length === 3) return p[0] * 60 + p[1] + p[2] / 60
  return NaN
}
export const mmss = (min) => {
  let m = Math.floor(min); let s = Math.round((min - m) * 60)
  if (s === 60) { m += 1; s = 0 }
  return `${m}:${String(s).padStart(2, '0')}`
}
export function resumoAtiv(tipoKey, s) {
  const t = TIPOS[tipoKey]
  if (!t || !s?.min) return ''
  const p = [`${mmss(s.min)} min`]
  if (s.km) p.push(`${+s.km.toFixed(2)} km`)
  if (s.km && t.ritmo === 'km') p.push(`${mmss(s.min / s.km)}/km`)
  if (s.km && t.ritmo === '100m') p.push(`${mmss(s.min / (s.km * 10))}/100 m`)
  if (s.km && t.velocidade) p.push(`${(s.km / (s.min / 60)).toFixed(1)} km/h`)
  if (s.fc) p.push(`FC ${s.fc}`)
  if (s.esforco !== undefined) p.push(`esforço ${s.esforco}`)
  return p.join(' · ')
}
// Sessões antigas guardavam o tipo na sessão; as novas guardam em cada bloco.
export const itemTipo = (h, item) => item.ativ || h.atividade?.tipo || null

export function ultimaDe(historico, tipo, papel = '') {
  const lista = Object.values(historico).sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id)
  for (const h of lista) {
    for (const item of h.itens) {
      if (item.tipo === 'cardio' && itemTipo(h, item) === tipo && (!papel || item.papel === papel)) {
        const r = resumoAtiv(tipo, item.series[0])
        if (r) return `${dataBR(h.data)}: ${r}`
      }
    }
  }
  return ''
}

export const blocoVazio = (tipo = 'corrida', papel = '') => ({ tipo, papel, sub: '', nome: '', dur: '', dist: '', esforco: '' })

export function blocoParaItem(b) {
  const t = TIPOS[b.tipo]
  const min = dur(b.dur)
  if (!t || !(min > 0)) return null
  const d = t.metros ? num(b.dist) / 1000 : num(b.dist)
  const serie = { min: +min.toFixed(2) }
  if (d > 0) serie.km = +d.toFixed(3)
  for (const [k] of t.extras) if (!Number.isNaN(num(b[k]))) serie[k] = num(b[k])
  if (!Number.isNaN(num(b.esforco))) serie.esforco = num(b.esforco)
  const nome = t.ask ? (b.nome.trim() || t.nome) : t.nome + (b.sub ? ` (${b.sub.toLowerCase()})` : '')
  return { nome, tipo: 'cardio', ativ: b.tipo, papel: b.papel, img: '', series: [serie] }
}

// Exercícios de cardio vindos do plano ou da busca não dizem o tipo: deduz pelo nome
// (o usuário pode trocar), para usar o mesmo formulário completo dos blocos de atividade.
export function formDoItem(item) {
  const n = (item.nome || '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
  const tipo = /corrida|correr|run/.test(n) ? 'corrida' : /caminh|walk/.test(n) ? 'caminhada'
    : /bicic|cicl|bike|pedal/.test(n) ? 'bicicleta' : /nata|swim/.test(n) ? 'natacao' : 'cardio'
  return { ...blocoVazio(tipo, item.papel || ''), ...(item.ativ ? { tipo: item.ativ } : {}) }
}
// Aplica o formulário ao item mantendo o nome do plano; sem duração válida, o item fica sem dados.
export function itemDoForm(item, b) {
  const r = blocoParaItem(b)
  return r
    ? { form: b, ativ: r.ativ, papel: b.papel, series: r.series }
    : { form: b, ativ: undefined, papel: b.papel, series: [{}] }
}
