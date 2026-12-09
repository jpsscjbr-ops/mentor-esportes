import { useState } from 'react'

const OBJETIVOS = ['Hipertrofia', 'Força', 'Emagrecimento', 'Corrida / endurance', 'Desempenho em esporte']
const DIAS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
const VAZIO = {
  idade: '', sexo: '', peso: '', altura: '', experiencia: 'Iniciante', dias: [], minutos: 60,
  objetivos: [], modalidades: '', diasEsporte: [], kmSemana: '', maiorDistancia: '', ritmo: '', meta: '', dataAlvo: '', lesoes: '',
}

export default function Perfil({ dados, gravar }) {
  const [p, setP] = useState({ ...VAZIO, ...dados.perfil })
  const [salvo, setSalvo] = useState(false)
  const mudar = (campo, valor) => { setP({ ...p, [campo]: valor }); setSalvo(false) }
  const campo = (nome) => ({ value: p[nome], onChange: (e) => mudar(nome, e.target.value) })

  function marcas(nome, opcoes) {
    return (
      <div className="fichas">
        {opcoes.map((o) => (
          <button type="button" key={o} className={p[nome].includes(o) ? 'marcada' : ''}
            aria-pressed={p[nome].includes(o)}
            onClick={() => mudar(nome, p[nome].includes(o) ? p[nome].filter((x) => x !== o) : [...p[nome], o])}>
            {o}
          </button>
        ))}
      </div>
    )
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); gravar('perfil', p); setSalvo(true) }}>
      <h1>Perfil e objetivo</h1>
      <div className="grade">
        <label>Idade<input type="number" min="10" max="100" required {...campo('idade')} /></label>
        <label>Sexo
          <select {...campo('sexo')}>
            <option value="">Não informar</option><option>Feminino</option><option>Masculino</option>
          </select>
        </label>
        <label>Peso (kg)<input type="number" step="0.1" min="25" max="300" required {...campo('peso')} /></label>
        <label>Altura (cm)<input type="number" min="100" max="250" required {...campo('altura')} /></label>
      </div>
      <label>Experiência de treino
        <select {...campo('experiencia')}>
          <option>Iniciante</option><option>Intermediário</option><option>Avançado</option>
        </select>
      </label>
      <h2>Disponibilidade</h2>
      {marcas('dias', DIAS)}
      <label>Minutos por sessão<input type="number" min="10" max="300" required {...campo('minutos')} /></label>
      <h2>Objetivos</h2>
      {marcas('objetivos', OBJETIVOS)}
      <label>Modalidades praticadas<input placeholder="Ex.: futsal, natação" {...campo('modalidades')} /></label>
      <p>Dias fixos de jogo ou treino do esporte</p>
      {marcas('diasEsporte', DIAS)}
      <h2>Corrida (se praticar)</h2>
      <div className="grade">
        <label>Km por semana hoje<input type="number" min="0" step="any" {...campo('kmSemana')} /></label>
        <label>Maior distância recente (km)<input type="number" min="0" step="any" {...campo('maiorDistancia')} /></label>
      </div>
      <label>Ritmo confortável<input placeholder="Ex.: 6:30 por km" {...campo('ritmo')} /></label>
      <label>Meta<input placeholder="Ex.: correr 10 km em 55 min" {...campo('meta')} /></label>
      <label>Data-alvo ou competição (opcional)<input type="date" {...campo('dataAlvo')} /></label>
      <label>Lesões, dores ou limitações<textarea rows="3" {...campo('lesoes')} /></label>
      <button className="primario">{salvo ? '✓ Salvo' : 'Salvar'}</button>
      <a href="#/triagem" className="cartao linha"><span>Triagem de saúde</span><strong>Abrir</strong></a>
    </form>
  )
}
