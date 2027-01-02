import { recuperacao } from './analise'
import { useEffect, useState } from 'react'
import { BASE_EXERCICIOS, disponivel } from './dados'
import { FICHAS } from './fichas'
import { ciclo } from './ciclo'
import { catalogo } from './Exercicios'
import { nuvem, token } from './store'
import { API } from './api'

const ORDEM = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']

// Até ~15 exercícios por músculo, compostos primeiro, para o pedido ficar curto.
export function candidatos(lista, local, experiencia, traducoes) {
  const porMusculo = {}
  return lista
    .filter((e) => e.category === 'strength' && disponivel(e, local) && (experiencia === 'Avançado' || e.level !== 'expert'))
    .sort((a, b) => (b.mechanic === 'compound') - (a.mechanic === 'compound') || (a.level > b.level ? 1 : -1))
    .filter((e) => (porMusculo[e.primaryMuscles[0]] = (porMusculo[e.primaryMuscles[0]] || 0) + 1) <= 15)
    .map((e) => [e.id, traducoes[e.id]?.nome || e.name, e.primaryMuscles[0], e.equipment || 'nenhum'])
}

export default function Plano({ dados, gravar }) {
  const { perfil, triagem, equipamentos: { locais }, plano, historico, traducoes } = dados
  const [lista, setLista] = useState([])
  const [onde, setOnde] = useState(plano.onde || {})
  const [pedido, setPedido] = useState('')
  const [estado, setEstado] = useState('')
  const [gerando, setGerando] = useState(false)
  useEffect(() => { catalogo().then(setLista).catch((e) => setEstado(e.message)) }, [])

  const dias = ORDEM.filter((d) => perfil?.dias?.includes(d))
  const ativos = locais.filter((l) => !l.indisponivel)
  const localDe = (d) => (ativos.some((l) => l.id === onde[d]) ? onde[d] : ativos[0]?.id)
  const bloqueio = !ativos.length ? ['equipamentos', 'Marque pelo menos um local como disponível em Aparelhos.']
    : !perfil ? ['perfil', 'Preencha o perfil e o objetivo.']
    : !dias.length ? ['perfil', 'Marque os dias disponíveis no perfil.']
    : !triagem ? ['triagem', 'Responda a triagem de saúde.']
    : triagem.alerta && !triagem.liberado ? ['triagem', 'A triagem pede avaliação médica antes de gerar treino.'] : null

  const regras = [...FICHAS, ...dados.fichas.lista.filter((f) => f.estado === 'aprovada')]
  const hoje = new Date().toLocaleDateString('sv')
  const fase = ciclo(hoje, perfil?.dataAlvo)
  const seteDias = new Date(Date.now() - 6 * 86400000).toLocaleDateString('sv')
  const kmRecentes = Object.values(historico).filter((t) => t.data >= seteDias)
    .flatMap((t) => t.itens.flatMap((i) => i.series)).reduce((n, s) => n + (+s.km || 0), 0)

  function montar(listaDias, extra = {}) {
    const usados = [...new Set(listaDias.map((d) => d.localId))].map((id) => locais.find((l) => l.id === id))
    return {
      fichas: regras.map(({ id, texto }) => ({ id, texto })),
      hoje, ciclo: fase, kmUltimos7Dias: kmRecentes,
      perfil, pedido,
      triagem: { alerta: triagem.alerta, liberado: triagem.liberado },
      dias: listaDias.map((d) => ({ dia: d.dia, localId: d.localId, minutos: d.minutos || +perfil.minutos })),
      equipamentos: Object.fromEntries(usados.map((l) => [l.id, l.itens.map((i) => i.nome)])),
      candidatos: Object.fromEntries(usados.map((l) => [l.id, candidatos(lista, l, perfil.experiencia, traducoes)])),
      historico: Object.values(historico).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 8)
        .map((t) => ({ data: t.data, dor: t.dor, notas: t.notas, prontidao: t.prontidao?.nivel, itens: t.itens.map((i) => ({ nome: i.nome, papel: i.papel, series: i.series })) })),
      recuperacao: Object.fromEntries(Object.entries(recuperacao(Object.values(historico), lista, hoje, traducoes)).filter(([, p]) => p < 85)),
      ...extra,
    }
  }

  async function pedir(corpo) {
    const r = await fetch(API + '/api/planejar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await token()}` },
      body: JSON.stringify(corpo),
    })
    const resposta = await r.json().catch(() => ({}))
    if (!r.ok) throw new Error(resposta.erro || `erro ${r.status}`)
    return resposta
  }

  const [ajustes, setAjustes] = useState({})
  const [ajustando, setAjustando] = useState('')
  async function ajustar(s) {
    setAjustando(s.dia)
    setEstado('')
    try {
      const corpo = montar([{ dia: s.dia, localId: s.localId }], { ajuste: ajustes[s.dia], sessaoAtual: [s.titulo, ...s.itens.map((i) => i.nome)] })
      const resposta = await pedir(corpo)
      const nova = resposta.sessoes[0]
      gravar('plano', { onde, atual: { ...plano.atual, sessoes: plano.atual.sessoes.map((x) => (x.dia === s.dia ? nova : x)) } })
      setAjustes({ ...ajustes, [s.dia]: '' })
    } catch (e) {
      setEstado(`Não foi possível ajustar: ${e.message}`)
    }
    setAjustando('')
  }

  async function gerar() {
    setGerando(true)
    setEstado('Montando sua semana (pode levar até um minuto)…')
    try {
      const corpo = montar(dias.map((d) => ({ dia: d, localId: localDe(d) })))
      const resposta = await pedir(corpo)
      gravar('plano', { onde, atual: { ...resposta, data: corpo.hoje } })
      setEstado('')
    } catch (e) {
      setEstado(`Não foi possível gerar: ${e.message}`)
    }
    setGerando(false)
  }

  // Traduz de uma vez (e guarda) os exercícios do plano que ainda estão em inglês.
  const [traduzindo, setTraduzindo] = useState(false)
  const faltam = [...new Set((plano.atual?.sessoes || []).flatMap((s) => s.itens.map((i) => i.id)).filter((id) => id && !traducoes[id]))]
  useEffect(() => {
    if (!nuvem || !faltam.length || traduzindo) return
    setTraduzindo(true)
    ;(async () => {
      try {
        for (let k = 0; k < faltam.length; k += 12) {
          const r = await fetch(API + '/api/traduzir', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await token()}` },
            body: JSON.stringify({ ids: faltam.slice(k, k + 12) }),
          })
          const c = await r.json().catch(() => ({}))
          if (!r.ok) break
          gravar('traducoes', c.traducoes || {}, true)
        }
      } finally { setTraduzindo(false) }
    })()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plano.atual?.data, faltam.length === 0])
  const exercicio = (id) => lista.find((e) => e.id === id)
  const nomeDe = (i) => (i.id && (traducoes[i.id]?.nome || exercicio(i.id)?.name)) || i.nome
  const alvo = (i) => [
    i.tipo === 'forca' ? `${i.series} × ${i.reps}` : i.min && `${i.min} min`,
    i.descanso && `descanso ${i.descanso}s`, i.obs,
  ].filter(Boolean).join(' · ')

  const feita = (s) => Object.values(historico).filter((t) => t.plano?.dia === s.dia && t.plano?.desde === plano.atual?.data).sort((a, b) => b.data.localeCompare(a.data))[0]
  const idade = plano.atual ? Math.round((new Date(hoje) - new Date(plano.atual.data)) / 86400000) : 0

  function treinar(s) {
    if (dados.treino.atual && !window.confirm('Substituir o treino em andamento?')) return
    gravar('treino', {
      atual: {
        id: Date.now(), data: new Date().toLocaleDateString('sv'), localId: s.localId, plano: { dia: s.dia, desde: plano.atual.data }, dor: '', notas: '',
        itens: s.itens.map((i) => ({
          nome: nomeDe(i), ...(i.id ? { id: i.id } : {}), tipo: i.tipo, img: exercicio(i.id)?.images[0] || '', alvo: alvo(i),
          series: Array.from({ length: i.tipo === 'forca' ? i.series : 1 }, () => ({})),
        })),
      },
    })
    window.location.hash = '#/treino'
  }

  if (bloqueio) {
    return <><h1>Plano da semana</h1><p className="alerta">{bloqueio[1]}</p><a className="cartao" href={`#/${bloqueio[0]}`}>Abrir</a></>
  }
  return (
    <>
      <h1>Plano da semana</h1>
      {plano.atual?.avisos?.map((a) => <p key={a} className="suave">{a}</p>)}
      {plano.atual && idade >= 7 && <p className="alerta">Este plano tem {idade} dias. Gere um novo abaixo para ele levar em conta os treinos que você fez desde então.</p>}
      {estado.startsWith('Não foi possível ajustar') && <p className="alerta">{estado}</p>}
      {fase && (
        <div className="cartao">
          <strong>{fase.semanas} semana(s) até {perfil.dataAlvo.split('-').reverse().join('/')}</strong>
          <p>Fase: {fase.fase}{fase.leve ? ' (semana mais leve)' : ''}</p>
          <p className="suave">{fase.foco}</p>
        </div>
      )}
      {kmRecentes > 0 && <p className="suave">Distância registrada nos últimos 7 dias: {+kmRecentes.toFixed(1)} km</p>}
      {plano.atual && <p>{plano.atual.resumo}</p>}
      {plano.atual?.sessoes.map((s) => (
        <details key={s.dia} className="cartao">
          <summary>{feita(s) ? '✓ ' : ''}{s.dia} · {s.titulo} ({locais.find((l) => l.id === s.localId)?.nome}){feita(s) ? ` · concluído em ${feita(s).data.split('-').reverse().slice(0, 2).join('/')}` : ''}</summary>
          {s.itens.map((i, k) => (
            <div key={k} className="item-plano">
              <strong>{nomeDe(i)}</strong>
              <small>{alvo(i)}</small>
              {exercicio(i.id) && (
                <details>
                  <summary>Como fazer{traduzindo && !traducoes[i.id] ? ' (traduzindo…)' : ''}</summary>
                  <div className="grade">{exercicio(i.id).images.map((img) => <img key={img} src={`${BASE_EXERCICIOS}exercises/${img}`} alt="" loading="lazy" crossOrigin="anonymous" />)}</div>
                  <ol>{(traducoes[i.id]?.passos || exercicio(i.id).instructions).map((x) => <li key={x}>{x}</li>)}</ol>
                </details>
              )}
            </div>
          ))}
          {s.fichas.map((id) => {
            const f = regras.find((x) => x.id === id)
            return f && <p key={id} className="suave">{f.texto} <em>{f.fonte}</em></p>
          })}
          <button className="primario" onClick={() => treinar(s)}>{feita(s) ? 'Treinar de novo' : 'Treinar agora'}</button>
          <details>
            <summary>Ajustar esta sessão</summary>
            <label>O que precisa mudar? (ex.: estou cansado, só tenho 30 min, ombro incomodando)
              <textarea rows="2" maxLength="300" value={ajustes[s.dia] || ''} onChange={(e) => setAjustes({ ...ajustes, [s.dia]: e.target.value })} />
            </label>
            <button disabled={!(ajustes[s.dia] || '').trim() || Boolean(ajustando)} onClick={() => ajustar(s)}>{ajustando === s.dia ? 'Ajustando…' : 'Refazer só esta sessão'}</button>
          </details>
        </details>
      ))}

      <h2>{plano.atual ? 'Gerar de novo' : 'Gerar a semana'}</h2>
      {dias.map((d) => (
        <label key={d}>{d}: onde?
          <select value={localDe(d)} onChange={(e) => setOnde({ ...onde, [d]: e.target.value })}>
            {ativos.map((l) => <option key={l.id} value={l.id}>{l.nome}</option>)}
          </select>
        </label>
      ))}
      {ativos.length < locais.length && <p className="suave">Locais indisponíveis ficam de fora. Mude em Aparelhos.</p>}
      <label>Pedido para esta semana (opcional)<textarea rows="2" value={pedido} placeholder="Ex.: joguei bola ontem, poupar pernas" onChange={(e) => setPedido(e.target.value)} /></label>
      {gerando && [1, 2, 3].map((n) => <div key={n} className="esqueleto" style={{ height: 64 }} />)}
      <button className="primario" disabled={gerando || !lista.length || !nuvem} onClick={gerar}>{plano.atual ? 'Gerar nova semana' : 'Gerar plano'}</button>
      {!nuvem && <p className="suave">Disponível só com login (Firebase configurado).</p>}
      {estado && <p className="suave">{estado}</p>}
    </>
  )
}
