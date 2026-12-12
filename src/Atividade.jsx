import { useState } from 'react'

const hoje = () => new Date().toLocaleDateString('sv')
const dataBR = (d) => d.split('-').reverse().join('/')
const num = (v) => (v === '' || v === undefined ? NaN : +String(v).replace(',', '.'))
const FC = [['fc', 'FC média (bpm)', 30, 230], ['fcmax', 'FC máxima (bpm)', 30, 240]]
const KCAL = ['kcal', 'Calorias ativas (kcal)', 0, 5000]

// Campos de cada tipo. Os dados vêm do relógio/Samsung Health; todos, exceto duração, são opcionais.
const TIPOS = {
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
      'Passos e distância ajudam a ver a regularidade ao longo da semana.',
    ],
  },
  bicicleta: {
    nome: 'Bicicleta', dist: 'km', velocidade: true,
    subtipos: ['Leve', 'Longo', 'Intervalado', 'Ergométrica'],
    extras: [...FC, ['cad', 'Cadência (rpm, se tiver sensor)', 0, 200], ['elev', 'Ganho de elevação (m)', 0, 5000], KCAL],
    ver: [
      'Velocidade média depende de vento e relevo; compare com FC e esforço.',
      'Ergométrica: sem GPS, a distância é estimada pelo aparelho.',
      'Pedalar é menos agressivo para as pernas que correr, mas também conta como carga.',
    ],
  },
  natacao: {
    nome: 'Natação', metros: true, ritmo: '100m',
    subtipos: ['Técnica', 'Contínua', 'Intervalada'],
    extras: [['piscina', 'Piscina (m)', 10, 100], ...FC, KCAL],
    ver: [
      'Tempo por 100 m mostra a evolução; compare no mesmo tipo de treino.',
      'A FC medida na água pode ser menos confiável.',
      'Anote o tipo (técnica, contínua ou intervalada) para comparar treinos iguais.',
    ],
  },
  esporte: {
    nome: 'Esporte / jogo', ask: 'Modalidade',
    subtipos: ['Treino', 'Jogo', 'Pelada'],
    extras: [...FC, ['elev', 'Distância percorrida (km), se o relógio mostrar', 0, 60], KCAL],
    ver: [
      'Esforço percebido e duração mostram a carga do dia, mesmo sem distância.',
      'FC média e máxima dão ideia da intensidade do jogo.',
      'Registrar os jogos permite ao plano evitar pernas pesadas na véspera.',
    ],
  },
  outro: {
    nome: 'Outra atividade', ask: 'Qual atividade?',
    subtipos: [],
    extras: [...FC, KCAL],
    ver: ['Anote duração, esforço e FC para o plano considerar a carga.'],
  },
}

function dur(texto) {
  const p = String(texto).trim().split(':').map(num)
  if (!p.length || p.some((x) => !(x >= 0))) return NaN
  if (p.length === 1) return p[0] // minutos
  if (p.length === 2) return p[0] + p[1] / 60 // mm:ss
  if (p.length === 3) return p[0] * 60 + p[1] + p[2] / 60 // h:mm:ss
  return NaN
}
const mmss = (min) => {
  let m = Math.floor(min); let s = Math.round((min - m) * 60)
  if (s === 60) { m += 1; s = 0 }
  return `${m}:${String(s).padStart(2, '0')}`
}
export function resumoAtiv(tipoKey, s) {
  const t = TIPOS[tipoKey]
  if (!t || !s?.min) return ''
  const partes = [`${mmss(s.min)} min`]
  if (s.km) partes.push(`${+s.km.toFixed(2)} km`)
  if (s.km && t.ritmo === 'km') partes.push(`${mmss(s.min / s.km)}/km`)
  if (s.km && t.ritmo === '100m') partes.push(`${mmss(s.min / (s.km * 10))}/100 m`)
  if (s.km && t.velocidade) partes.push(`${(s.km / (s.min / 60)).toFixed(1)} km/h`)
  if (s.fc) partes.push(`FC ${s.fc}`)
  if (s.esforco !== undefined) partes.push(`esforço ${s.esforco}`)
  return partes.join(' · ')
}

export default function Atividade({ dados, gravar }) {
  const [tipo, setTipo] = useState('corrida')
  const [f, setF] = useState({ data: hoje(), sub: '', nome: '', dur: '', dist: '', esforco: '', dor: '', notas: '' })
  const [salvo, setSalvo] = useState(false)
  const t = TIPOS[tipo]
  const campo = (k) => ({ value: f[k] ?? '', onChange: (e) => { setF({ ...f, [k]: e.target.value }); setSalvo(false) } })

  const min = dur(f.dur)
  const dist = t.metros ? num(f.dist) / 1000 : num(f.dist)
  const prev = { min, km: dist > 0 ? dist : 0, fc: num(f.fc), esforco: num(f.esforco) }
  const ao_vivo = min > 0 ? resumoAtiv(tipo, { ...prev, fc: prev.fc || undefined, esforco: undefined }) : ''
  const atividades = Object.values(dados.historico).filter((h) => h.atividade).sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id)
  const ultima = atividades.find((h) => h.atividade.tipo === tipo)

  function salvar(e) {
    e.preventDefault()
    if (!(min > 0)) return
    const serie = { min: +min.toFixed(2) }
    if (dist > 0) serie.km = +dist.toFixed(3)
    for (const [k] of t.extras) if (!Number.isNaN(num(f[k]))) serie[k] = num(f[k])
    if (!Number.isNaN(num(f.esforco))) serie.esforco = num(f.esforco)
    const nome = t.ask ? (f.nome.trim() || t.nome) : t.nome + (f.sub ? ` (${f.sub.toLowerCase()})` : '')
    const id = Date.now()
    gravar('historico', {
      [id]: { id, data: f.data, localId: '', dor: f.dor, notas: f.notas, atividade: { tipo, sub: f.sub }, itens: [{ nome, tipo: 'cardio', img: '', series: [serie] }] },
    }, true)
    setF({ data: f.data, sub: '', nome: '', dur: '', dist: '', esforco: '', dor: '', notas: '' })
    setSalvo(true)
  }

  return (
    <>
      <h1>Registrar atividade</h1>
      <p className="suave">Preencha com os dados do relógio ou do Samsung Health. Só a duração é obrigatória.</p>
      <div className="fichas">
        {Object.entries(TIPOS).map(([k, v]) => (
          <button key={k} type="button" className={k === tipo ? 'marcada' : ''} aria-pressed={k === tipo}
            onClick={() => { setTipo(k); setF({ ...f, sub: '', nome: '' }); setSalvo(false) }}>{v.nome}</button>
        ))}
      </div>

      <form onSubmit={salvar}>
        <label>Data<input type="date" required {...campo('data')} /></label>
        {t.subtipos.length > 0 && (
          <label>Tipo de treino
            <select {...campo('sub')}><option value="">Não informar</option>{t.subtipos.map((s) => <option key={s}>{s}</option>)}</select>
          </label>
        )}
        {t.ask && <label>{t.ask}<input {...campo('nome')} placeholder={tipo === 'esporte' ? 'Ex.: futsal' : ''} /></label>}
        <div className="grade">
          <label>Duração<input inputMode="text" required placeholder="45 ou 32:15 ou 1:05:30" {...campo('dur')} /></label>
          {(t.dist || t.metros) && (
            <label>Distância ({t.metros ? 'm' : 'km'})<input type="number" inputMode="decimal" min="0" step="any" {...campo('dist')} /></label>
          )}
        </div>
        {f.dur && !(min > 0) && <p className="alerta">Duração inválida. Use minutos (45), mm:ss (32:15) ou h:mm:ss (1:05:30).</p>}
        {ao_vivo && <p className="cartao"><strong>{ao_vivo}</strong></p>}
        <div className="grade">
          {t.extras.map(([k, rotulo, mn, mx]) => (
            <label key={k}>{rotulo}<input type="number" inputMode="decimal" min={mn} max={mx} step="any" {...campo(k)} /></label>
          ))}
          <label>Esforço percebido (0-10)<input type="number" inputMode="decimal" min="0" max="10" step="any" {...campo('esforco')} /></label>
        </div>
        <label>Dor ou sintoma (deixe vazio se não houve)<input {...campo('dor')} /></label>
        {f.dor && <p className="alerta">Não aumente a carga enquanto houver dor, e procure um profissional se ela persistir. Dor no peito, desmaio ou falta de ar fora do normal pedem atendimento de urgência.</p>}
        <label>Observações<textarea rows="2" placeholder="Clima, terreno, como se sentiu…" {...campo('notas')} /></label>
        <button className="primario" disabled={!(min > 0)}>{salvo ? '✓ Salvo' : 'Salvar atividade'}</button>
      </form>

      {ultima && <p className="suave">Última vez ({dataBR(ultima.data)}): {resumoAtiv(tipo, ultima.itens[0].series[0])}</p>}

      <details className="cartao">
        <summary>O que observar em: {t.nome}</summary>
        <ul>{t.ver.map((x) => <li key={x}>{x}</li>)}</ul>
        <small className="suave">Dicas gerais de interpretação, que não vêm dos seus artigos.</small>
      </details>

      <h2>Atividades recentes</h2>
      {!atividades.length && <p className="suave">Nenhuma atividade registrada aqui ainda.</p>}
      {atividades.slice(0, 10).map((h) => (
        <div key={h.id} className="cartao bloco">
          <strong>{dataBR(h.data)} · {h.itens[0].nome}</strong>
          <small>{resumoAtiv(h.atividade.tipo, h.itens[0].series[0])}</small>
          {h.dor && <small className="suave">Dor/sintoma: {h.dor}</small>}
          <div className="fichas">
            <button onClick={() => {
              if (!window.confirm('Apagar esta atividade?')) return
              const resto = { ...dados.historico }; delete resto[h.id]; gravar('historico', resto)
            }}>Apagar</button>
          </div>
        </div>
      ))}
    </>
  )
}
