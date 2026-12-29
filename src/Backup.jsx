import { useState } from 'react'

const baixar = (nome, texto, tipo) => {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([texto], { type: tipo }))
  a.download = nome
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
const aspas = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`

export function paraCSV(historico) {
  const cab = ['data', 'local', 'atividade', 'papel', 'serie', 'carga_kg', 'reps', 'rir', 'esforco', 'min', 'km', 'fc', 'dor', 'notas']
  const linhas = Object.values(historico).sort((a, b) => a.data.localeCompare(b.data) || a.id - b.id).flatMap((t) =>
    t.itens.flatMap((i) => (i.series?.length ? i.series : [{}]).map((s, k) => [
      t.data, t.localId, i.nome, i.papel || '', k + 1, s.carga, s.reps, s.rir, s.esforco, s.min, s.km, s.fc, t.dor, t.notas].map(aspas).join(','))))
  return [cab.join(','), ...linhas].join('\n')
}

export default function Backup({ dados, gravar }) {
  const [aviso, setAviso] = useState('')
  async function importar(e) {
    const arquivo = e.target.files?.[0]
    e.target.value = ''
    if (!arquivo) return
    try {
      const j = JSON.parse(await arquivo.text())
      const h = j.historico
      if (!h || typeof h !== 'object') throw new Error('arquivo sem histórico')
      const novos = Object.values(h).filter((t) => t && t.id && t.data && Array.isArray(t.itens) && !dados.historico[t.id])
      if (!novos.length) return setAviso('Nada novo para importar.')
      gravar('historico', Object.fromEntries(novos.map((t) => [t.id, t])), true)
      setAviso(`${novos.length} treino(s) importado(s).`)
    } catch (err) {
      setAviso(`Não foi possível importar: ${err.message}`)
    }
  }
  return (
    <>
      <h2>Backup dos dados</h2>
      <div className="fichas">
        <button onClick={() => baixar(`mentor-${new Date().toLocaleDateString('sv')}.json`, JSON.stringify(dados, null, 1), 'application/json')}>Exportar tudo (JSON)</button>
        <button disabled={!Object.keys(dados.historico).length} onClick={() => baixar('mentor-historico.csv', paraCSV(dados.historico), 'text/csv')}>Histórico (CSV)</button>
        <label className="botao">Importar JSON<input type="file" accept="application/json,.json" className="oculto" onChange={importar} /></label>
      </div>
      <p className="suave">{aviso || 'A importação só acrescenta treinos que ainda não existem; não apaga nada.'}</p>
    </>
  )
}
