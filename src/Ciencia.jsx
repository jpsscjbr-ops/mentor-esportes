import { useState } from 'react'
import { FICHAS } from './fichas'
import { nuvem, token } from './store'
import { API } from './api'

const SUGESTOES = ['resistance training volume hypertrophy', 'concurrent training endurance strength', 'running injury prevention training load', 'weight loss exercise resistance training', 'half marathon training intensity distribution']

async function chamar(corpo) {
  const r = await fetch(API + '/api/ciencia', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await token()}` }, body: JSON.stringify(corpo) })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.erro || `erro ${r.status}`)
  return j
}

export default function Ciencia({ dados, gravar }) {
  const lista = dados.fichas.lista
  const [q, setQ] = useState('')
  const [artigos, setArtigos] = useState(null)
  const [estado, setEstado] = useState('')
  const salvar = (nova) => gravar('fichas', { lista: nova })
  const mudar = (id, m) => salvar(lista.map((f) => (f.id === id ? { ...f, ...m } : f)))

  async function buscar(texto) {
    setEstado('Buscando…'); setArtigos(null)
    try { setArtigos((await chamar({ acao: 'buscar', consulta: texto })).artigos); setEstado('') } catch (e) { setEstado(`Não foi possível buscar: ${e.message}`) }
  }
  async function extrair(a) {
    if (lista.some((f) => f.pmid === a.pmid)) return setEstado('Este artigo já virou uma regra.')
    setEstado(`Extraindo regra de PMID ${a.pmid}…`)
    try {
      const f = await chamar({ acao: 'extrair', pmid: a.pmid })
      salvar([...lista, { id: `P${a.pmid}`, ...f, estado: 'pendente' }])
      setEstado('Regra criada e aguardando sua aprovação.')
    } catch (e) { setEstado(`Não foi possível extrair: ${e.message}`) }
  }

  const grupo = (estadoF, titulo) => {
    const itens = lista.filter((f) => f.estado === estadoF)
    return itens.length > 0 && (
      <>
        <h2>{titulo}</h2>
        {itens.map((f) => (
          <div key={f.id} className="cartao bloco">
            {estadoF === 'pendente'
              ? <textarea rows="3" aria-label="Texto da regra" value={f.texto} onChange={(e) => mudar(f.id, { texto: e.target.value })} />
              : <p>{f.texto}</p>}
            <small className="suave">{f.fonte}{f.populacao ? ` · Vale para: ${f.populacao}` : ''}</small>
            <div className="fichas">
              {estadoF === 'pendente' && <button className="marcada" onClick={() => mudar(f.id, { estado: 'aprovada' })}>Aprovar</button>}
              {estadoF === 'aprovada' && <button onClick={() => mudar(f.id, { estado: 'pendente' })}>Suspender</button>}
              <button onClick={() => salvar(lista.filter((x) => x.id !== f.id))}>Excluir</button>
            </div>
          </div>
        ))}
      </>
    )
  }

  return (
    <>
      <h1>Ciência</h1>
      <p className="suave">O plano usa só regras aprovadas. Estudos novos entram como pendentes até você revisar.</p>
      {grupo('pendente', 'Aguardando aprovação')}
      {grupo('aprovada', 'Suas regras aprovadas')}
      <h2>Regras iniciais (dos seus artigos)</h2>
      {FICHAS.map((f) => <p key={f.id} className="cartao">{f.texto}<br /><small className="suave">{f.fonte}</small></p>)}

      <h2>Buscar no PubMed</h2>
      {!nuvem && <p className="suave">Disponível só com login (Firebase configurado).</p>}
      <form onSubmit={(e) => { e.preventDefault(); buscar(q) }}>
        <input value={q} required minLength="3" placeholder="Em inglês, ex.: resistance training volume" onChange={(e) => setQ(e.target.value)} />
        <button className="primario" disabled={!nuvem}>Buscar revisões e ensaios</button>
      </form>
      <div className="fichas">{SUGESTOES.map((s) => <button key={s} disabled={!nuvem} onClick={() => { setQ(s); buscar(s) }}>{s}</button>)}</div>
      {estado && <p className="suave">{estado}</p>}
      {artigos?.length === 0 && <p className="suave">Nada encontrado.</p>}
      {artigos?.map((a) => (
        <div key={a.pmid} className="cartao bloco">
          <strong>{a.titulo}</strong>
          <small className="suave">{a.autor} et al. · {a.revista} {a.ano} · {a.tipo.split(',')[0]}</small>
          <div className="fichas">
            <a href={`https://pubmed.ncbi.nlm.nih.gov/${a.pmid}/`} target="_blank" rel="noreferrer"><button>Abrir</button></a>
            {a.temResumo && <button onClick={() => extrair(a)}>Criar regra</button>}
          </div>
        </div>
      ))}
    </>
  )
}
