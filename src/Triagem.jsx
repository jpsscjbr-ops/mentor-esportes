import { useState } from 'react'

const PERGUNTAS = [
  'Tem doença do coração ou dos vasos, diabetes ou doença renal diagnosticada?',
  'Sente dor ou aperto no peito, em repouso ou durante esforço?',
  'Tem falta de ar fora do normal em repouso ou em esforço leve?',
  'Já desmaiou ou sente tontura com frequência?',
  'Sente palpitações ou batimentos irregulares?',
  'Tem inchaço nos tornozelos ou dor na panturrilha ao caminhar?',
  'Tem pressão alta sem controle?',
  'Algum médico já orientou você a restringir atividade física?',
  'Tem problema em osso ou articulação que piora com exercício?',
  'Está grávida ou teve parto nos últimos meses?',
]

export default function Triagem({ dados, gravar }) {
  const anterior = dados.triagem
  const [respostas, setRespostas] = useState(anterior?.respostas || {})
  const [liberado, setLiberado] = useState(anterior?.liberado || false)
  const [salvo, setSalvo] = useState(false)

  const completo = PERGUNTAS.every((_, i) => respostas[i] !== undefined)
  const alerta = Object.values(respostas).includes(true)

  return (
    <form onSubmit={(e) => {
      e.preventDefault()
      gravar('triagem', { respostas, alerta, liberado: alerta && liberado, data: new Date().toISOString() })
      setSalvo(true)
    }}>
      <h1>Triagem de saúde</h1>
      <p className="suave">Não substitui avaliação médica. Refaça se sua saúde mudar.</p>
      {PERGUNTAS.map((texto, i) => (
        <fieldset key={texto} className="cartao">
          <legend className="oculto">{texto}</legend>
          <p>{texto}</p>
          <div className="fichas">
            {[[true, 'Sim'], [false, 'Não']].map(([valor, nome]) => (
              <button type="button" key={nome} className={respostas[i] === valor ? 'marcada' : ''}
                aria-pressed={respostas[i] === valor}
                onClick={() => { setRespostas({ ...respostas, [i]: valor }); setSalvo(false) }}>
                {nome}
              </button>
            ))}
          </div>
        </fieldset>
      ))}
      {alerta && (
        <div className="alerta">
          <p>Procure avaliação médica antes de começar ou de aumentar a intensidade. Se houver dor no peito, desmaio ou falta de ar agora, busque atendimento de urgência.</p>
          <label className="caixa">
            <input type="checkbox" checked={liberado} onChange={(e) => { setLiberado(e.target.checked); setSalvo(false) }} />
            Já fui avaliado e liberado para treinar
          </label>
        </div>
      )}
      <button className="primario" disabled={!completo}>
        {salvo ? '✓ Salvo' : completo ? 'Salvar' : 'Responda todas'}
      </button>
    </form>
  )
}
