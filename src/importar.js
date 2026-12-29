// Leitura de arquivos GPX e TCX exportados do relógio ou de apps (Strava, Samsung Health quando exporta).
// Só extrai o que dá para ler com segurança; o usuário confere tudo antes de salvar.
const num = (v) => (v == null || v === '' ? NaN : +v)
const tag = (xml, nome) => xml.match(new RegExp(`<(?:\\w+:)?${nome}[^>]*>\\s*([^<]*?)\\s*</(?:\\w+:)?${nome}>`, 'i'))?.[1]
const todos = (xml, nome) => [...xml.matchAll(new RegExp(`<(?:\\w+:)?${nome}[^>]*>\\s*([^<]*?)\\s*</(?:\\w+:)?${nome}>`, 'gi'))].map((m) => m[1])

function tipoDe(texto = '') {
  const t = texto.toLowerCase()
  if (/run|corrid|jog/.test(t)) return 'corrida'
  if (/walk|hik|caminh/.test(t)) return 'caminhada'
  if (/bik|cycl|ciclis|ride/.test(t)) return 'bicicleta'
  if (/swim|nata/.test(t)) return 'natacao'
  return 'outro'
}

function haversine(a, b) {
  const R = 6371000, rad = (x) => (x * Math.PI) / 180
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

function lerGPX(xml) {
  const pts = [...xml.matchAll(/<(?:trkpt|rtept)\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:trkpt|rtept)>)/gi)].map((m) => ({
    lat: num(m[1].match(/lat="([^"]+)"/)?.[1]), lon: num(m[1].match(/lon="([^"]+)"/)?.[1]),
    t: Date.parse(tag(m[2] || '', 'time')), hr: num(tag(m[2] || '', 'hr')),
  })).filter((p) => !Number.isNaN(p.lat) && !Number.isNaN(p.lon))
  if (pts.length < 2) throw new Error('GPX sem pontos de trajeto')
  // Alguns exports trazem só a rota (sem horários nem frequência cardíaca): a distância ainda vale.
  const tempos = pts.map((p) => p.t).filter((t) => !Number.isNaN(t))
  let metros = 0
  for (let i = 1; i < pts.length; i++) metros += haversine(pts[i - 1], pts[i])
  const hrs = pts.map((p) => p.hr).filter((h) => h > 0)
  return {
    inicio: tempos.length ? Math.min(...tempos) : NaN,
    segundos: tempos.length > 1 ? (Math.max(...tempos) - Math.min(...tempos)) / 1000 : NaN,
    metros, fc: hrs.length ? hrs.reduce((a, b) => a + b, 0) / hrs.length : NaN, fcmax: hrs.length ? Math.max(...hrs) : NaN,
    tipo: tipoDe(tag(xml.match(/<trk>[\s\S]*?<\/trk>/i)?.[0] || xml, 'type') || tag(xml, 'name')),
  }
}

function lerTCX(xml) {
  const voltas = [...xml.matchAll(/<Lap\b([^>]*)>([\s\S]*?)<\/Lap>/gi)]
  if (!voltas.length) throw new Error('TCX sem voltas')
  const seg = voltas.reduce((a, m) => a + (num(tag(m[2], 'TotalTimeSeconds')) || 0), 0)
  const metros = voltas.reduce((a, m) => a + (num(tag(m[2], 'DistanceMeters')) || 0), 0)
  const medias = voltas.map((m) => num(tag(m[2].match(/<AverageHeartRateBpm[\s\S]*?<\/AverageHeartRateBpm>/i)?.[0] || '', 'Value'))).filter((v) => v > 0)
  const maximas = voltas.map((m) => num(tag(m[2].match(/<MaximumHeartRateBpm[\s\S]*?<\/MaximumHeartRateBpm>/i)?.[0] || '', 'Value'))).filter((v) => v > 0)
  return {
    inicio: Date.parse(voltas[0][1].match(/StartTime="([^"]+)"/i)?.[1]),
    segundos: seg, metros,
    fc: medias.length ? medias.reduce((a, b) => a + b, 0) / medias.length : NaN, fcmax: maximas.length ? Math.max(...maximas) : NaN,
    tipo: tipoDe(xml.match(/<Activity\b[^>]*Sport="([^"]+)"/i)?.[1]),
  }
}

// Devolve { inicio (ms), data (AAAA-MM-DD local), min, km, fc, fcmax, tipo }.
export function lerArquivo(texto) {
  const xml = String(texto)
  const r = /<gpx\b/i.test(xml) ? lerGPX(xml) : /<TrainingCenterDatabase\b/i.test(xml) ? lerTCX(xml) : null
  if (!r) throw new Error('formato não reconhecido (use GPX ou TCX)')
  if (!(r.segundos > 0) && !(r.metros > 50)) throw new Error('não encontrei duração nem distância no arquivo')
  const data = Number.isNaN(r.inicio) ? '' : new Date(r.inicio).toLocaleDateString('sv')
  return {
    inicio: r.inicio, data, tipo: r.tipo,
    min: r.segundos > 0 ? +(r.segundos / 60).toFixed(1) : NaN,
    km: r.metros > 50 ? +(r.metros / 1000).toFixed(2) : NaN,
    fc: Number.isNaN(r.fc) ? NaN : Math.round(r.fc), fcmax: Number.isNaN(r.fcmax) ? NaN : Math.round(r.fcmax),
  }
}

// Vários arquivos da mesma saída (caminhada, corrida, caminhada) viram blocos com papéis.
const peso = (a) => (a.min > 0 ? a.min : a.km > 0 ? a.km * 6 : 0)
export function paraBlocos(atividades, blocoVazio) {
  const lista = [...atividades].sort((a, b) => (a.inicio || 0) - (b.inicio || 0))
  const principal = lista.length === 1 ? 0 : lista.reduce((m, a, i) => (peso(a) > peso(lista[m]) ? i : m), 0)
  return lista.map((a, i) => {
    const tipo = ['corrida', 'caminhada', 'bicicleta', 'natacao'].includes(a.tipo) ? a.tipo : 'outro'
    const papel = lista.length === 1 ? 'Principal' : i < principal ? 'Aquecimento' : i > principal ? 'Volta à calma' : 'Principal'
    const b = blocoVazio(tipo, papel)
    return { ...b, dur: Number.isNaN(a.min) ? '' : String(a.min), dist: Number.isNaN(a.km) ? '' : String(tipo === 'natacao' ? Math.round(a.km * 1000) : a.km), fc: Number.isNaN(a.fc) ? '' : String(a.fc), fcmax: Number.isNaN(a.fcmax) ? '' : String(a.fcmax) }
  })
}
