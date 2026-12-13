import { useEffect, useState } from 'react'
import { BASE_EXERCICIOS, disponivel } from './dados'
import { catalogo } from './Exercicios'
import BlocoForm from './Bloco'
import { blocoParaItem, blocoVazio, resumoAtiv } from './ativ'

const CAMPOS = {
  forca: [['carga', 'kg'], ['reps', 'reps'], ['esforco', 'esforço 0-10']],
  cardio: [['min', 'minutos'], ['km', 'km'], ['fc', 'FC média'], ['esforco', 'esforço 0-10']],
}
const hoje = () => new Date().toLocaleDateString('sv')
const dataBR = (d) => d.split('-').reverse().join('/')
const sem = (s) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
const resumo = (item) => item.ativ ? resumoAtiv(item.ativ, item.series[0]) : item.series
  .map((s) => CAMPOS[item.tipo].filter(([c]) => s[c]).map(([c, r]) => (c === 'esforco' ? `esf. ${s[c]}` : `${s[c]} ${r}`)).join(' × '))
  .filter(Boolean).join(' | ')
let fimDescanso = 0 // sobrevive à troca de aba

function Descanso() {
  const [agora, setAgora] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => {
      setAgora(Date.now())
      if (fimDescanso && Date.now() >= fimDescanso) { fimDescanso = 0; navigator.vibrate?.([300, 150, 300]) }
    }, 250)
    return () => clearInterval(t)
  }, [])
  const resta = Math.max(0, Math.ceil((fimDescanso - agora) / 1000))
  return (
    <div className="cartao descanso">
      <strong>Descanso {resta ? `${Math.floor(resta / 60)}:${String(resta % 60).padStart(2, '0')}` : ''}</strong>
      <div className="fichas">
        {[60, 90, 120, 180].map((s) => (
          <button key={s} onClick={() => { fimDescanso = Date.now() + s * 1000; setAgora(Date.now()) }}>{s}s</button>
        ))}
        {resta > 0 && <button onClick={() => { fimDescanso = 0; setAgora(Date.now()) }}>Parar</button>}
      </div>
    </div>
  )
}

export default function Treino({ dados, gravar }) {
  const atual = dados.treino.atual
  const { locais } = dados.equipamentos
  const historico = Object.values(dados.historico).sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id)
  const [lista, setLista] = useState([])
  const [busca, setBusca] = useState('')
  const [novoCardio, setNovoCardio] = useState(() => blocoVazio('cardio', 'Volta à calma'))
  useEffect(() => { catalogo().then(setLista).catch(() => {}) }, [])

  const gravarAtual = (t) => gravar('treino', { atual: t })
  const mudar = (m) => gravarAtual({ ...atual, ...m })
  const mudarItem = (i, m) => mudar({ itens: atual.itens.map((x, j) => (j === i ? { ...x, ...m } : x)) })
  const anterior = (nome) => {
    for (const t of historico) {
      const item = t.itens.find((x) => x.nome === nome)
      if (item) return `${dataBR(t.data)}: ${resumo(item)}`
    }
  }

  if (!atual) {
    const novo = (itens, localId) => gravarAtual({ id: Date.now(), data: hoje(), localId, itens, dor: '', notas: '' })
    return (
      <>
        <h1>Treino</h1>
        <p className="suave">Começar um treino em:</p>
        <div className="fichas">
          {locais.filter((l) => !l.indisponivel).map((l) => <button key={l.id} className="marcada" onClick={() => novo([], l.id)}>{l.nome}</button>)}
        </div>
        <h2>Histórico</h2>
        {!historico.length && <p className="suave">Nenhum treino registrado.</p>}
        {historico.map((t) => (
          <details key={t.id} className="cartao">
            <summary>{dataBR(t.data)} · {locais.find((l) => l.id === t.localId)?.nome || 'Local'} · {t.itens.length} atividade(s)</summary>
            {t.itens.map((x, i) => <p key={i}><strong>{x.nome}</strong><br /><small>{resumo(x)}</small></p>)}
            {t.dor && <p className="alerta">Dor/sintoma: {t.dor}</p>}
            {t.notas && <p className="suave">{t.notas}</p>}
            <div className="fichas">
              <button onClick={() => novo(t.itens.map((x) => ({ ...x, series: x.series.map((s) => ({ ...s, esforco: '' })) })), t.localId)}>Repetir treino</button>
              <button onClick={() => {
                if (!window.confirm('Apagar este treino?')) return
                const resto = { ...dados.historico }
                delete resto[t.id]
                gravar('historico', resto)
              }}>Apagar</button>
            </div>
          </details>
        ))}
      </>
    )
  }

  const local = locais.find((l) => l.id === atual.localId)
  const nomeDe = (e) => dados.traducoes[e.id]?.nome || e.name
  const achados = busca.trim().length < 2 ? [] : lista
    .filter((e) => (!local || disponivel(e, local)) && sem(`${nomeDe(e)} ${e.name}`).includes(sem(busca)))
    .slice(0, 8)
  const adicionar = (nome, tipo, img = '') => {
    mudar({ itens: [...atual.itens, { nome, tipo, img, series: [{}] }] })
    setBusca('')
  }

  return (
    <>
      <h1>Treino em {local?.nome}</h1>
      <label>Data<input type="date" value={atual.data} onChange={(e) => e.target.value && mudar({ data: e.target.value })} /></label>
      <Descanso />
      {atual.itens.map((item, i) => (
        <div key={i} className="cartao bloco">
          <div className="linha">
            <strong>{item.papel ? `${item.papel}: ` : ''}{item.nome}</strong>
            <button aria-label={`Remover ${item.nome}`} onClick={() => mudar({ itens: atual.itens.filter((_, j) => j !== i) })}>✕</button>
          </div>
          {item.img && <img className="mini" src={`${BASE_EXERCICIOS}exercises/${item.img}`} alt="" crossOrigin="anonymous" />}
          {item.alvo && <small>Meta: {item.alvo}</small>}
          {anterior(item.nome) && <small className="suave">Última vez, {anterior(item.nome)}</small>}
          {item.ativ ? <p className="resumo-vivo num">{resumo(item)}</p> : item.series.map((serie, k) => (
            <div key={k} className="serie">
              <span>{k + 1}</span>
              {CAMPOS[item.tipo].map(([campo, rotulo]) => (
                <input key={campo} type="number" inputMode="decimal" min="0" step="any" placeholder={rotulo} aria-label={`${rotulo}, série ${k + 1}`}
                  value={serie[campo] ?? ''}
                  onChange={(e) => mudarItem(i, { series: item.series.map((s, j) => (j === k ? { ...s, [campo]: e.target.value } : s)) })} />
              ))}
            </div>
          ))}
          <div className="fichas" hidden={Boolean(item.ativ)}>
            <button onClick={() => mudarItem(i, { series: [...item.series, { ...item.series.at(-1) }] })}>+ Série</button>
            {item.series.length > 1 && <button onClick={() => mudarItem(i, { series: item.series.slice(0, -1) })}>− Série</button>}
          </div>
        </div>
      ))}

      <h2>Adicionar atividade</h2>
      <input type="search" aria-label="Nome da atividade" placeholder="Buscar exercício ou escrever atividade" value={busca} onChange={(e) => setBusca(e.target.value)} />
      {achados.map((e) => (
        <button key={e.id} onClick={() => adicionar(nomeDe(e), e.category === 'cardio' ? 'cardio' : 'forca', e.images[0])}>{nomeDe(e)}</button>
      ))}
      {busca.trim() && (
        <div className="fichas">
          <button onClick={() => adicionar(busca.trim(), 'forca')}>+ “{busca.trim()}” (séries)</button>
          <button onClick={() => adicionar(busca.trim(), 'cardio')}>+ “{busca.trim()}” (tempo/distância)</button>
        </div>
      )}

      <h2>Adicionar cardio à sessão</h2>
      <p className="suave">Por exemplo, o cardio depois da musculação. Fica como um bloco separado, na mesma sessão.</p>
      <BlocoForm b={novoCardio} rotulo="Novo bloco" historico={dados.historico} onChange={setNovoCardio} />
      <button disabled={!blocoParaItem(novoCardio)} onClick={() => {
        mudar({ itens: [...atual.itens, blocoParaItem(novoCardio)] })
        setNovoCardio(blocoVazio('cardio', 'Volta à calma'))
      }}>Adicionar bloco de cardio</button>

      <label>Dor ou sintoma (deixe vazio se não houve)<input value={atual.dor} onChange={(e) => mudar({ dor: e.target.value })} /></label>
      {atual.dor && <p className="alerta">Não aumente a carga enquanto houver dor, e procure um profissional se ela persistir. Dor no peito, desmaio ou falta de ar fora do normal pedem atendimento de urgência.</p>}
      <label>Observações<textarea rows="2" value={atual.notas} onChange={(e) => mudar({ notas: e.target.value })} /></label>
      <button className="primario" disabled={!atual.itens.length} onClick={() => {
        fimDescanso = 0
        gravar('historico', { [atual.id]: atual }, true)
        gravarAtual(null)
        window.scrollTo(0, 0)
      }}>Concluir treino</button>
      <button onClick={() => window.confirm('Descartar este treino?') && gravarAtual(null)}>Descartar</button>
    </>
  )
}
