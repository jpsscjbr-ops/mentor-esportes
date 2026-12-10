import { useState } from 'react'
import { GRUPOS, SUGESTOES, TIPOS } from './dados'

export default function Equipamentos({ dados, gravar }) {
  const { locais } = dados.equipamentos
  const [id, setId] = useState(locais[0].id)
  const [nome, setNome] = useState('')
  const [tipo, setTipo] = useState('')
  const [novoLocal, setNovoLocal] = useState('')
  const local = locais.find((l) => l.id === id) || locais[0]

  const gravarLocais = (lista) => gravar('equipamentos', { locais: lista })
  const alterar = (mudancas) => gravarLocais(locais.map((l) => (l.id === local.id ? { ...l, ...mudancas } : l)))
  const tem = (n) => local.itens.some((i) => i.nome.toLowerCase() === n.toLowerCase())
  const alternar = (n, t) =>
    alterar({ itens: tem(n) ? local.itens.filter((i) => i.nome !== n) : [...local.itens, { nome: n, tipo: t }] })

  const proprios = local.itens.filter((i) => !SUGESTOES.some(([n]) => n === i.nome))

  return (
    <>
      <h1>Equipamentos</h1>
      <p className="suave">Escolha o local e marque o que há nele. Salva automaticamente.</p>
      <div className="fichas">
        {locais.map((l) => (
          <button key={l.id} className={l.id === local.id ? 'marcada' : ''} onClick={() => setId(l.id)}>
            {l.nome} ({l.itens.length}){l.indisponivel ? ' · indisponível' : ''}
          </button>
        ))}
      </div>

      <label className="caixa">
        <input type="checkbox" checked={!local.indisponivel} onChange={(e) => alterar({ indisponivel: !e.target.checked })} />
        Posso treinar em “{local.nome}” agora
      </label>
      {locais.every((l) => l.indisponivel) && <p className="alerta">Nenhum local está disponível: o plano não poderá ser gerado.</p>}

      <h2>Por grupo muscular</h2>
      {Object.entries(GRUPOS).map(([grupo, itens]) => (
        <details key={grupo} className="cartao">
          <summary>{grupo} ({itens.filter(([n]) => tem(n)).length}/{itens.length})</summary>
          <button onClick={() => {
            const todos = itens.every(([n]) => tem(n))
            const resto = local.itens.filter((i) => !itens.some(([n]) => n === i.nome))
            alterar({ itens: todos ? resto : [...resto, ...itens.map(([nome, tipo]) => ({ nome, tipo }))] })
          }}>{itens.every(([n]) => tem(n)) ? 'Desmarcar todos' : 'Marcar todos'}</button>
          <div className="fichas">
            {itens.map(([n, t]) => (
              <button key={n} className={tem(n) ? 'marcada' : ''} aria-pressed={tem(n)} onClick={() => alternar(n, t)}>
                {n}
              </button>
            ))}
          </div>
        </details>
      ))}

      {proprios.length > 0 && <h2>Equipamentos adicionados por você</h2>}
      {proprios.map((i) => (
        <div key={i.nome} className="cartao linha">
          <span>{i.nome}<br /><small className="suave">{TIPOS[i.tipo]}</small></span>
          <button onClick={() => alternar(i.nome, i.tipo)}>Remover</button>
        </div>
      ))}
      <details className="cartao">
      <summary>Adicionar equipamento que não está na lista (opcional)</summary>
      <form onSubmit={(e) => {
        e.preventDefault()
        const n = nome.trim()
        if (n && !tem(n)) alterar({ itens: [...local.itens, { nome: n, tipo }] })
        setNome(''); setTipo('')
      }}>
        <label>Nome<input value={nome} placeholder="Ex.: cadeira extensora" onChange={(e) => setNome(e.target.value)} /></label>
        <label>Tipo no catálogo
          <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
            {Object.entries(TIPOS).map(([v, r]) => <option key={v} value={v}>{r}</option>)}
          </select>
        </label>
        <button className="primario" disabled={!nome.trim()}>Adicionar em {local.nome}</button>
      </form>
      </details>

      {local.ocultos.length > 0 && (
        <button onClick={() => alterar({ ocultos: [] })}>
          Reexibir {local.ocultos.length} exercício(s) ocultado(s)
        </button>
      )}

      <details className="cartao">
      <summary>Criar outro local (opcional)</summary>
      <form onSubmit={(e) => {
        e.preventDefault()
        const novo = { id: `local-${Date.now()}`, nome: novoLocal.trim(), itens: [], ocultos: [] }
        if (!novo.nome) return
        gravarLocais([...locais, novo]); setId(novo.id); setNovoLocal('')
      }}>
        <label>Nome do local<input value={novoLocal} placeholder="Ex.: academia do prédio" onChange={(e) => setNovoLocal(e.target.value)} /></label>
        <button disabled={!novoLocal.trim()}>Criar local</button>
      </form>
      </details>
      {locais.length > 1 && (
        <button onClick={() => {
          if (!window.confirm(`Excluir o local "${local.nome}"?`)) return
          const resto = locais.filter((l) => l.id !== local.id)
          gravarLocais(resto); setId(resto[0].id)
        }}>Excluir local “{local.nome}”</button>
      )}
    </>
  )
}
