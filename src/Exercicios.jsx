import { useEffect, useState } from 'react'
import { BASE_EXERCICIOS, CATEGORIAS, MUSCULOS, NIVEIS, TIPOS, disponivel } from './dados'
import { nuvem, token } from './store'
import { API } from './api'

let cache
export const catalogo = () => (cache ||= fetch('/exercises.json').then((r) => {
  if (!r.ok) throw new Error('catálogo indisponível')
  return r.json()
}).catch((e) => { cache = null; throw e }))

const sem = (s) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
const equipamento = (e) => (e === 'body only' ? 'Peso do corpo' : e ? TIPOS[e] : 'Sem equipamento')
// filtros sobrevivem à ida e volta da tela de detalhe
let filtros = { localId: '', musculo: '', categoria: '', busca: '', limite: 30 }

export default function Exercicios({ dados, gravar }) {
  const [lista, setLista] = useState(null)
  const [erro, setErro] = useState('')
  const [f, setF] = useState(filtros)
  const [aberto, setAberto] = useState(null)
  const { locais } = dados.equipamentos

  useEffect(() => { catalogo().then(setLista).catch((e) => setErro(e.message)) }, [])
  const mudar = (m) => { filtros = { ...f, limite: 30, ...m }; setF(filtros) }

  if (erro) return <p className="alerta">{erro}</p>
  if (!lista) return <><h1>Catálogo</h1>{[1, 2, 3, 4, 5].map((n) => <div key={n} className="esqueleto" style={{ height: 76 }} />)}</>
  if (aberto) return <Detalhe ex={aberto} dados={dados} gravar={gravar} voltar={() => setAberto(null)} />

  const local = locais.find((l) => l.id === f.localId)
  const nomeDe = (e) => dados.traducoes[e.id]?.nome || e.name
  const achados = lista.filter((e) =>
    (!local || disponivel(e, local)) &&
    (!f.musculo || e.primaryMuscles.includes(f.musculo)) &&
    (!f.categoria || e.category === f.categoria) &&
    sem(`${nomeDe(e)} ${e.name}`).includes(sem(f.busca)))

  const opcoes = (obj) => Object.entries(obj).map(([v, r]) => <option key={v} value={v}>{r}</option>)

  return (
    <>
      <h1>Catálogo</h1>
      <input type="search" aria-label="Buscar" placeholder="Buscar (nomes em inglês)" value={f.busca}
        onChange={(e) => mudar({ busca: e.target.value })} />
      <select aria-label="Local" value={f.localId} onChange={(e) => mudar({ localId: e.target.value })}>
        <option value="">Todos os equipamentos</option>
        {locais.map((l) => <option key={l.id} value={l.id}>Disponíveis em: {l.nome}</option>)}
      </select>
      <div className="grade">
        <select aria-label="Músculo" value={f.musculo} onChange={(e) => mudar({ musculo: e.target.value })}>
          <option value="">Todos os músculos</option>{opcoes(MUSCULOS)}
        </select>
        <select aria-label="Categoria" value={f.categoria} onChange={(e) => mudar({ categoria: e.target.value })}>
          <option value="">Todas as categorias</option>{opcoes(CATEGORIAS)}
        </select>
      </div>
      <p className="suave">{achados.length} exercício(s)</p>
      {achados.slice(0, f.limite).map((e) => (
        <button key={e.id} className="cartao exercicio" onClick={() => { setAberto(e); window.scrollTo(0, 0) }}>
          {e.images[0] && <img src={`${BASE_EXERCICIOS}exercises/${e.images[0]}`} alt="" loading="lazy" crossOrigin="anonymous" />}
          <span>
            <strong>{nomeDe(e)}</strong><br />
            <small className="suave">{e.primaryMuscles.map((m) => MUSCULOS[m]).join(', ')} · {equipamento(e.equipment)}</small>
          </span>
        </button>
      ))}
      {achados.length > f.limite && <button onClick={() => mudar({ limite: f.limite + 30 })}>Mostrar mais</button>}
    </>
  )
}

function Detalhe({ ex, dados, gravar, voltar }) {
  const [estado, setEstado] = useState('')
  const traducao = dados.traducoes[ex.id]
  const { locais } = dados.equipamentos

  async function traduzir() {
    setEstado('Traduzindo…')
    try {
      const r = await fetch(API + '/api/traduzir', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await token()}` },
        body: JSON.stringify({ id: ex.id }),
      })
      const corpo = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(corpo.erro || `erro ${r.status}`)
      gravar('traducoes', { [ex.id]: corpo }, true)
      setEstado('')
    } catch (e) {
      setEstado(`Não foi possível traduzir: ${e.message}`)
    }
  }

  function alternarOculto(localId) {
    gravar('equipamentos', {
      locais: locais.map((l) => l.id !== localId ? l : {
        ...l,
        ocultos: l.ocultos.includes(ex.id) ? l.ocultos.filter((i) => i !== ex.id) : [...l.ocultos, ex.id],
      }),
    })
  }

  return (
    <>
      <button onClick={voltar}>← Voltar</button>
      <h1>{traducao?.nome || ex.name}</h1>
      <p className="suave">
        {[...ex.primaryMuscles, ...ex.secondaryMuscles].map((m) => MUSCULOS[m]).join(', ')} · {equipamento(ex.equipment)} · {NIVEIS[ex.level]}
      </p>
      <div className="grade">
        {ex.images.map((img, i) => (
          <figure key={img}>
            <img src={`${BASE_EXERCICIOS}exercises/${img}`} alt={`${ex.name}, posição ${i + 1}`} crossOrigin="anonymous" />
            <figcaption className="suave">Posição {i + 1}</figcaption>
          </figure>
        ))}
      </div>
      <h2>Como fazer</h2>
      <ol lang={traducao ? 'pt-BR' : 'en'}>
        {(traducao?.passos || ex.instructions).map((p) => <li key={p}>{p}</li>)}
      </ol>
      {!traducao && nuvem && <button className="primario" onClick={traduzir}>Traduzir para português</button>}
      {estado && <p className="suave">{estado}</p>}
      <h2>Não dá para fazer em algum local?</h2>
      <p className="suave">Marque para tirar este exercício da lista daquele local.</p>
      <div className="fichas">
        {locais.map((l) => (
          <button key={l.id} className={l.ocultos.includes(ex.id) ? 'marcada' : ''}
            aria-pressed={l.ocultos.includes(ex.id)} onClick={() => alternarOculto(l.id)}>
            {l.nome}
          </button>
        ))}
      </div>
    </>
  )
}
