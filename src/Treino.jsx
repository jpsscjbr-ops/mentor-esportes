import { useEffect, useState } from 'react'
import { BASE_EXERCICIOS, disponivel } from './dados'
import { catalogo } from './Exercicios'
import BlocoForm from './Bloco'
import { blocoParaItem, blocoVazio, formDoItem, itemDoForm, resumoAtiv } from './ativ'
import { aquecimento, est1RM, evolucao, prontidao, recuperacao, resumoParaIA, sugestao } from './analise'
import { MUSCULOS } from './dados'

const CAMPOS = {
  forca: [['carga', 'kg'], ['reps', 'reps'], ['rir', 'RIR'], ['esforco', 'esforço 0-10']],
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

  // Mantém a tela ligada durante o treino (onde o navegador permite).
  const [teladaOn, setTeladaOn] = useState(false)
  useEffect(() => {
    if (!atual || !navigator.wakeLock) return undefined
    let trava
    const pedir = async () => { try { trava = await navigator.wakeLock.request('screen'); setTeladaOn(true) } catch { setTeladaOn(false) } }
    const voltou = () => document.visibilityState === 'visible' && pedir()
    pedir()
    document.addEventListener('visibilitychange', voltou)
    return () => { document.removeEventListener('visibilitychange', voltou); trava?.release?.(); setTeladaOn(false) }
  }, [Boolean(atual)])
  const hist = Object.values(dados.historico)
  const [copiado, setCopiado] = useState(false)
  const [pront, setPront] = useState({ sono: 3, energia: 3, dor: 3, alerta: false })
  const [trocando, setTrocando] = useState(-1)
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
        <button disabled={!historico.length} onClick={async () => {
          const texto = resumoParaIA({ perfil: dados.perfil, historico: hist, rec: recuperacao(hist, lista, hoje(), dados.traducoes) })
          try { await navigator.clipboard.writeText(texto); setCopiado(true); setTimeout(() => setCopiado(false), 2500) } catch { window.prompt('Copie o texto:', texto) }
        }}>{copiado ? 'Copiado! Cole no seu chat de IA' : 'Copiar resumo para IA'}</button>
        {!historico.length && <p className="suave">Nenhum treino registrado.</p>}
        {historico.map((t) => (
          <details key={t.id} className="cartao">
            <summary>{dataBR(t.data)} · {locais.find((l) => l.id === t.localId)?.nome || 'Local'} · {t.itens.length} atividade(s)</summary>
            {t.itens.map((x, i) => <p key={i}><strong>{x.nome}</strong><br /><small>{resumo(x)}</small></p>)}
            {t.dor && <p className="alerta">Dor/sintoma: {t.dor}</p>}
            {t.notas && <p className="suave">{t.notas}</p>}
            <div className="fichas">
              <button onClick={() => novo(t.itens.map((x) => ({ ...x, series: x.series.map((s) => ({ ...s, esforco: '', feito: false })), ...(x.form ? { form: { ...x.form, esforco: '' } } : {}) })), t.localId)}>Repetir treino</button>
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
  const adicionar = (nome, tipo, img = '', id) => {
    mudar({ itens: [...atual.itens, { nome, tipo, img, ...(id ? { id } : {}), series: [{}] }] })
    setBusca('')
  }

  const doCatalogo = (item) => lista.find((e) => (item.id && e.id === item.id) || nomeDe(e) === item.nome || e.name === item.nome)
  const outrosHistoricos = (t) => hist.filter((x) => x.id !== t?.id)
  const alternativas = (item) => {
    const ex = doCatalogo(item)
    if (!ex || !local) return []
    const emUso = new Set(atual.itens.map((x) => x.nome))
    return lista.filter((e) => e.id !== ex.id && e.category === ex.category && e.primaryMuscles[0] === ex.primaryMuscles[0]
      && disponivel(e, local) && !emUso.has(nomeDe(e)))
      .sort((a, b) => (b.equipment === ex.equipment) - (a.equipment === ex.equipment) || (b.mechanic === ex.mechanic) - (a.mechanic === ex.mechanic)).slice(0, 6)
  }
  const trocar = (i, e) => { mudarItem(i, { nome: nomeDe(e), id: e.id, img: e.images[0], series: atual.itens[i].series.map(() => ({})) }); setTrocando(-1) }
  const nunca = (i, ex) => {
    if (!window.confirm('Não sugerir mais este exercício neste local? (dá para reexibir em Aparelhos)')) return
    gravar('equipamentos', { locais: locais.map((l) => (l.id === atual.localId ? { ...l, ocultos: [...new Set([...l.ocultos, ex.id])] } : l)) })
    setTrocando(i)
  }
  const aplicarProntidao = () => {
    const r = prontidao(pront)
    mudar({
      prontidao: { ...pront, nivel: r.nivel, texto: r.texto },
      itens: r.nivel === 'baixa' ? atual.itens.map((x) => (x.tipo === 'forca' && !x.ativ && x.series.length > 2 ? { ...x, series: x.series.slice(0, -1) } : x)) : atual.itens,
    })
  }
  const estrelas = [1, 2, 3, 4, 5]

  return (
    <>
      <h1>Treino em {local?.nome}</h1>
      {(() => {
        const todas = atual.itens.filter((x) => x.tipo === 'forca' && !x.ativ).flatMap((x) => x.series)
        return todas.length > 0 && (
          <>
            <small className="suave">{todas.filter((x) => x.feito).length} de {todas.length} séries feitas</small>
            <div className="progresso"><i style={{ width: `${(todas.filter((x) => x.feito).length / todas.length) * 100}%` }} /></div>
          </>
        )
      })()}
      {!atual.prontidao ? (
        <div className="cartao bloco">
          <strong>Como você está hoje?</strong>
          {[['sono', 'Sono'], ['energia', 'Energia'], ['dor', 'Músculos (5 = sem dor)']].map(([c, r]) => (
            <label key={c}>{r}
              <select value={pront[c]} onChange={(e) => setPront({ ...pront, [c]: +e.target.value })}>{estrelas.map((n) => <option key={n} value={n}>{n}</option>)}</select>
            </label>
          ))}
          <label className="caixa"><input type="checkbox" checked={pront.alerta} onChange={(e) => setPront({ ...pront, alerta: e.target.checked })} />Dor no peito, tontura ou falta de ar fora do normal</label>
          <div className="fichas">
            <button className="primario" onClick={aplicarProntidao}>Aplicar</button>
            <button onClick={() => mudar({ prontidao: { nivel: 'pulado', texto: '' } })}>Pular</button>
          </div>
        </div>
      ) : atual.prontidao.texto && <p className={atual.prontidao.nivel === 'parar' ? 'alerta' : 'suave'}>{atual.prontidao.texto}</p>}
      {teladaOn && <small className="suave">Tela ligada durante o treino.</small>}
      <label>Data<input type="date" value={atual.data} onChange={(e) => e.target.value && mudar({ data: e.target.value })} /></label>
      <Descanso />
      {atual.itens.map((item, i) => (item.tipo === 'cardio' && (item.form || !item.ativ)) ? (
        // Mesmo formulário dos blocos de atividade: corrida/caminhada do plano ou avulsa registram o mesmo.
        <BlocoForm key={i} b={item.form || formDoItem(item)} historico={dados.historico}
          rotulo={`${item.papel ? `${item.papel}: ` : ''}${item.nome}`}
          extra={item.alvo && <small>Meta: {item.alvo}</small>}
          onRemover={() => mudar({ itens: atual.itens.filter((_, j) => j !== i) })}
          onChange={(b) => mudarItem(i, itemDoForm(item, b))} />
      ) : (
        <div key={i} className="cartao bloco">
          <div className="linha">
            <strong>{item.papel ? `${item.papel}: ` : ''}{item.nome}</strong>
            <button aria-label={`Remover ${item.nome}`} onClick={() => mudar({ itens: atual.itens.filter((_, j) => j !== i) })}>✕</button>
          </div>
          {item.img && <img className="mini" src={`${BASE_EXERCICIOS}exercises/${item.img}`} alt="" crossOrigin="anonymous" />}
          {item.alvo && <small>Meta: {item.alvo}</small>}
          {anterior(item.nome) && <small className="suave">Última vez, {anterior(item.nome)}</small>}
          {item.tipo === 'forca' && !item.ativ && (() => {
            const sug = sugestao(hist, item.nome, item.alvo)
            const evo = evolucao(hist, item.nome)
            const melhor = evo.length ? Math.max(...evo.map((p) => p.valor)) : 0
            const agora = Math.max(0, ...item.series.map((x) => est1RM(x.carga, x.reps)))
            return (
              <>
                {sug && (
                  <div className="faixa cartao bloco">
                    <small>Sugestão para hoje</small>
                    <strong>{sug.carga} kg × {sug.reps}</strong>
                    <small className="suave">{sug.motivo}</small>
                    <button onClick={() => mudarItem(i, { series: item.series.map((x) => ({ ...x, carga: x.carga || String(sug.carga), reps: x.reps || String(sug.reps) })) })}>Usar nas séries vazias</button>
                  </div>
                )}
                {(() => {
                  const base = Math.max(0, ...item.series.map((x) => +x.carga || 0)) || sug?.carga || 0
                  const rampa = aquecimento(base)
                  return rampa.length > 0 && (
                    <details>
                      <summary>Aquecimento para {base} kg</summary>
                      {rampa.map((r, k) => <p key={k}>{r.carga} kg × {r.reps}</p>)}
                      <small className="suave">Séries leves e sem falha, com pouco descanso. Convenção geral.</small>
                    </details>
                  )
                })()}
                {melhor > 0 && <small className="suave">Melhor 1RM estimado: {melhor} kg{agora > melhor ? ' · com estes números você bate o recorde' : ''}</small>}
                {evo.length >= 3 && (
                  <svg viewBox="0 0 100 28" className="spark" role="img" aria-label="Evolução do 1RM estimado">
                    <polyline fill="none" stroke="var(--marca)" strokeWidth="2" points={evo.slice(-12).map((p, k, a) => `${(k / (a.length - 1)) * 100},${26 - ((p.valor - Math.min(...a.map((q) => q.valor))) / ((Math.max(...a.map((q) => q.valor)) - Math.min(...a.map((q) => q.valor))) || 1)) * 24}`).join(' ')} />
                  </svg>
                )}
              </>
            )
          })()}
          {item.tipo === 'forca' && !item.ativ && i === atual.itens.findIndex((x) => x.tipo === 'forca' && !x.ativ) && <small className="suave">RIR (opcional): quantas repetições você ainda conseguiria fazer ao terminar a série.</small>}
          {item.ativ ? <p className="resumo-vivo num">{resumo(item)}</p> : item.series.map((serie, k) => {
            const campo = (c, rotulo) => (
              <input key={c} type="number" inputMode="decimal" min="0" step="any" placeholder={rotulo} aria-label={`${rotulo}, série ${k + 1}`}
                value={serie[c] ?? ''}
                onChange={(e) => mudarItem(i, { series: item.series.map((s, j) => (j === k ? { ...s, [c]: e.target.value } : s)) })} />
            )
            if (item.tipo !== 'forca') {
              return <div key={k} className="serie"><span>{k + 1}</span>{CAMPOS[item.tipo].map(([c, r]) => campo(c, r))}</div>
            }
            const marcar = () => {
              const feito = !serie.feito
              mudarItem(i, { series: item.series.map((s, j) => (j === k ? { ...s, feito } : s)) })
              if (feito) { navigator.vibrate?.(15); fimDescanso = Date.now() + (+(item.alvo || '').match(/descanso (\d+)s/)?.[1] || 90) * 1000 }
            }
            return (
              <div key={k}>
                <div className={`serie forca${serie.feito ? ' ok' : ''}`}>
                  <span>{k + 1}</span>{campo('carga', 'kg')}{campo('reps', 'reps')}{campo('rir', 'RIR')}
                  <button className="feito" aria-pressed={Boolean(serie.feito)} aria-label={`Série ${k + 1} feita`} onClick={marcar}>✓</button>
                </div>
              </div>
            )
          })}
          <div className="fichas" hidden={Boolean(item.ativ)}>
            <button onClick={() => mudarItem(i, { series: [...item.series, { ...item.series.at(-1), feito: false }] })}>+ Série</button>
            {item.series.length > 1 && <button onClick={() => mudarItem(i, { series: item.series.slice(0, -1) })}>− Série</button>}
            {item.tipo === 'forca' && !item.ativ && doCatalogo(item) && <button onClick={() => setTrocando(trocando === i ? -1 : i)}>Trocar exercício</button>}
          </div>
          {trocando === i && (
            <div className="bloco">
              <small className="suave">Mesmo músculo, com o que há neste local:</small>
              {alternativas(item).map((e) => <button key={e.id} onClick={() => trocar(i, e)}>{nomeDe(e)}</button>)}
              {!alternativas(item).length && <small className="suave">Nenhuma alternativa disponível aqui.</small>}
              <button onClick={() => nunca(i, doCatalogo(item))}>Nunca mais sugerir este exercício aqui</button>
            </div>
          )}
        </div>
      ))}

      <h2>Adicionar atividade</h2>
      <input type="search" aria-label="Nome da atividade" placeholder="Buscar exercício ou escrever atividade" value={busca} onChange={(e) => setBusca(e.target.value)} />
      {achados.map((e) => (
        <button key={e.id} onClick={() => adicionar(nomeDe(e), e.category === 'cardio' ? 'cardio' : 'forca', e.images[0], e.id)}>{nomeDe(e)}</button>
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
