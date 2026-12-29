import { useState } from 'react'
import BlocoForm from './Bloco'
import { lerArquivo, paraBlocos } from './importar'
import { TIPOS, blocoParaItem, blocoVazio, dataBR, dur, hoje, itemTipo, mmss, resumoAtiv } from './ativ'

export default function Atividade({ dados, gravar }) {
  const [data, setData] = useState(hoje())
  const [blocos, setBlocos] = useState([blocoVazio('corrida')])
  const [dor, setDor] = useState('')
  const [notas, setNotas] = useState('')
  const [salvo, setSalvo] = useState(false)
  const [aviso, setAviso] = useState('')
  async function importar(e) {
    const arquivos = [...(e.target.files || [])]
    e.target.value = ''
    if (!arquivos.length) return
    try {
      const lidas = []
      for (const f of arquivos.slice(0, 6)) lidas.push(lerArquivo(await f.text()))
      setBlocos(paraBlocos(lidas, blocoVazio))
      if (lidas[0].data) setData(lidas.sort((a, b) => a.inicio - b.inicio)[0].data)
      setSalvo(false)
      const semHora = lidas.some((l) => Number.isNaN(l.min))
      const semFc = lidas.every((l) => Number.isNaN(l.fc))
      setAviso(`${lidas.length} arquivo(s) lido(s). Confira os blocos e a data antes de salvar.${semHora ? ' O arquivo não tem horários: digite a duração (e a data, se precisar).' : ''}${semFc ? ' Sem frequência cardíaca no arquivo: digite a média que o relógio mostrou.' : ''}`)
    } catch (err) {
      setAviso(`Não foi possível ler: ${err.message}`)
    }
  }

  const sessoes = Object.values(dados.historico).filter((h) => h.atividade).sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id)
  const preenchidos = blocos.filter((b) => b.dur.trim())
  const invalido = preenchidos.some((b) => !(dur(b.dur) > 0))
  const itens = preenchidos.map(blocoParaItem).filter(Boolean)
  const totalMin = itens.reduce((n, i) => n + i.series[0].min, 0)
  const totalKm = itens.reduce((n, i) => n + (i.series[0].km || 0), 0)
  const mudar = (k, nb) => { setBlocos(blocos.map((b, j) => (j === k ? nb : b))); setSalvo(false) }
  const tiposUsados = [...new Set(blocos.map((b) => b.tipo))]

  function salvar(e) {
    e.preventDefault()
    if (!itens.length || invalido) return
    const principal = itens.reduce((a, b) => (b.series[0].min > a.series[0].min ? b : a))
    const id = Date.now()
    gravar('historico', { [id]: { id, data, localId: '', dor, notas, atividade: { sessao: true, tipo: principal.ativ }, itens } }, true)
    setBlocos([blocoVazio('corrida')]); setDor(''); setNotas(''); setSalvo(true)
  }

  return (
    <>
      <h1>Registrar sessão</h1>
      <p className="suave">Uma sessão pode ter vários blocos, como caminhada, corrida e caminhada. Só a duração é obrigatória em cada bloco.</p>
      <label className="botao">Importar GPX/TCX do relógio<input type="file" multiple accept=".gpx,.tcx,application/gpx+xml,application/xml,text/xml" className="oculto" onChange={importar} /></label>
      {aviso && <p className="suave">{aviso}</p>}
      <div className="fichas">
        <button type="button" onClick={() => { setBlocos([blocoVazio('caminhada', 'Aquecimento'), ...blocos]); setSalvo(false) }}>+ Aquecimento</button>
        <button type="button" onClick={() => { setBlocos([...blocos, blocoVazio('caminhada', 'Volta à calma')]); setSalvo(false) }}>+ Volta à calma</button>
        <button type="button" onClick={() => { setBlocos([...blocos, blocoVazio('cardio')]); setSalvo(false) }}>+ Outro bloco</button>
        {sessoes[0] && (
          <button type="button" onClick={() => {
            setBlocos(sessoes[0].itens.map((i) => blocoVazio(itemTipo(sessoes[0], i) || 'outro', i.papel || ''))); setSalvo(false)
          }}>Usar a estrutura da última</button>
        )}
      </div>

      <form onSubmit={salvar}>
        <label>Data<input type="date" required value={data} onChange={(e) => setData(e.target.value)} /></label>
        {blocos.map((b, k) => (
          <BlocoForm key={k} b={b} rotulo={`Bloco ${k + 1}`} historico={dados.historico}
            onChange={(nb) => mudar(k, nb)} onRemover={blocos.length > 1 ? () => { setBlocos(blocos.filter((_, j) => j !== k)); setSalvo(false) } : undefined} />
        ))}
        {itens.length > 0 && (
          <div className="total">
            <span>Total da sessão</span>
            <strong className="num">{mmss(totalMin)} min{totalKm > 0 ? ` · ${+totalKm.toFixed(2)} km` : ''}</strong>
          </div>
        )}
        {invalido && <p className="alerta">Há um bloco com duração inválida.</p>}
        <label>Dor ou sintoma (deixe vazio se não houve)<input value={dor} onChange={(e) => setDor(e.target.value)} /></label>
        {dor && <p className="alerta">Não aumente a carga enquanto houver dor, e procure um profissional se ela persistir. Dor no peito, desmaio ou falta de ar fora do normal pedem atendimento de urgência.</p>}
        <label>Observações<textarea rows="2" placeholder="Clima, terreno, como se sentiu…" value={notas} onChange={(e) => setNotas(e.target.value)} /></label>
        <button className="primario" disabled={!itens.length || invalido}>{salvo ? '✓ Salvo' : 'Salvar sessão'}</button>
      </form>

      <details className="cartao">
        <summary>O que observar</summary>
        {tiposUsados.map((k) => (
          <div key={k}><strong>{TIPOS[k].nome}</strong><ul>{TIPOS[k].ver.map((x) => <li key={x}>{x}</li>)}</ul></div>
        ))}
        <small className="suave">Dicas gerais de interpretação, que não vêm dos seus artigos.</small>
      </details>

      <h2>Sessões recentes</h2>
      {!sessoes.length && <p className="suave">Nenhuma sessão registrada aqui ainda.</p>}
      {sessoes.slice(0, 10).map((h) => (
        <div key={h.id} className="cartao bloco">
          <strong className="num">{dataBR(h.data)}</strong>
          {h.itens.map((i, k) => (
            <small key={k}>{i.papel ? `${i.papel}: ` : ''}{i.nome} · {resumoAtiv(itemTipo(h, i), i.series[0])}</small>
          ))}
          {h.dor && <small className="suave">Dor/sintoma: {h.dor}</small>}
          <div className="fichas">
            <button onClick={() => {
              if (!window.confirm('Apagar esta sessão?')) return
              const resto = { ...dados.historico }; delete resto[h.id]; gravar('historico', resto)
            }}>Apagar</button>
          </div>
        </div>
      ))}
    </>
  )
}
