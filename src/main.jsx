import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { carregar, entrar, nuvem, observarUsuario, sair, salvar } from './store'
import { LOCAIS_PADRAO } from './dados'
import Perfil from './Perfil'
import Triagem from './Triagem'
import Equipamentos from './Equipamentos'
import Exercicios from './Exercicios'
import Treino from './Treino'
import Plano from './Plano'
import Ciencia from './Ciencia'
import Atividade from './Atividade'
import './estilo.css'

const NOMES = ['perfil', 'triagem', 'equipamentos', 'traducoes', 'treino', 'historico', 'plano', 'fichas']
const ABAS = [['', 'Início'], ['plano', 'Plano'], ['treino', 'Treino'], ['atividade', 'Atividade'], ['exercicios', 'Exercícios'], ['equipamentos', 'Aparelhos'], ['perfil', 'Perfil']]

const rotaAtual = () => window.location.hash.slice(2)

function App() {
  const [usuario, setUsuario] = useState(undefined)
  const [dados, setDados] = useState(null)
  const [erro, setErro] = useState('')
  const [rota, setRota] = useState(rotaAtual)

  useEffect(() => observarUsuario((u) => { setDados(null); setUsuario(u) }), [])
  useEffect(() => {
    const mudar = () => { setRota(rotaAtual()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', mudar)
    return () => window.removeEventListener('hashchange', mudar)
  }, [])
  useEffect(() => {
    if (!usuario) return
    setErro('')
    // Se a leitura falhar, nada é editável: evita sobrescrever a nuvem com dados vazios.
    Promise.all(NOMES.map((n) => carregar(usuario.uid, n)))
      .then(([perfil, triagem, equipamentos, traducoes, treino, historico, plano, fichas]) => setDados({
        perfil, triagem,
        equipamentos: equipamentos || { locais: LOCAIS_PADRAO },
        traducoes: traducoes || {},
        treino: treino || { atual: null },
        historico: historico || {},
        plano: plano || {},
        fichas: fichas || { lista: [] },
      }))
      .catch((e) => setErro(e.message))
  }, [usuario])

  function gravar(nome, valor, merge = false) {
    setDados((d) => ({ ...d, [nome]: merge ? { ...d[nome], ...valor } : valor }))
    salvar(usuario.uid, nome, valor, merge).catch((e) => setErro(`Não foi possível salvar: ${e.message}`))
  }

  if (usuario === undefined) return <p className="centro">Carregando…</p>
  if (!usuario) {
    return (
      <div className="centro">
        <h1>Mentor de Esportes</h1>
        <button className="primario" onClick={() => entrar().catch((e) => setErro(e.message))}>
          Entrar com Google
        </button>
        {erro && <p className="alerta">{erro}</p>}
      </div>
    )
  }
  if (!dados) {
    return (
      <div className="centro">
        <p>{erro ? `Não foi possível carregar: ${erro}` : 'Carregando…'}</p>
        {erro && <button onClick={() => window.location.reload()}>Tentar de novo</button>}
        {erro && nuvem && <button onClick={sair}>Sair</button>}
      </div>
    )
  }

  const props = { dados, gravar }
  const telas = {
    perfil: <Perfil {...props} />,
    triagem: <Triagem {...props} />,
    equipamentos: <Equipamentos {...props} />,
    exercicios: <Exercicios {...props} />,
    treino: <Treino {...props} />,
    atividade: <Atividade {...props} />,
    plano: <Plano {...props} />,
    ciencia: <Ciencia {...props} />,
  }

  return (
    <>
      <main>
        {erro && <p className="alerta" onClick={() => setErro('')}>{erro}</p>}
        {telas[rota] || <Inicio dados={dados} />}
      </main>
      <nav>
        {ABAS.map(([id, nome]) => (
          <a key={id} href={`#/${id}`} className={rota === id ? 'ativa' : ''}>{nome}</a>
        ))}
      </nav>
    </>
  )
}

function Inicio({ dados }) {
  const itens = dados.equipamentos.locais.reduce((n, l) => n + l.itens.length, 0)
  const passos = [
    ['perfil', 'Perfil e objetivo', Boolean(dados.perfil), 'Preencher'],
    ['triagem', 'Triagem de saúde', Boolean(dados.triagem), 'Responder'],
    ['equipamentos', 'Equipamentos disponíveis', itens > 0, 'Informar'],
  ]
  return (
    <>
      <h1>Mentor de Esportes</h1>
      {passos.map(([rota, nome, feito, acao]) => (
        <a key={rota} href={`#/${rota}`} className="cartao linha">
          <span>{nome}</span>
          <strong>{feito ? '✓ Feito' : acao}</strong>
        </a>
      ))}
      <a href="#/ciencia" className="cartao linha"><span>Ciência: regras e estudos</span><strong>Abrir</strong></a>
      {dados.triagem?.alerta && !dados.triagem.liberado && (
        <p className="alerta">Sua triagem indica que você deve passar por avaliação médica antes de treinar com intensidade.</p>
      )}
      <a href="#/plano" className="cartao linha"><span>Plano da semana</span><strong>Abrir</strong></a>
      {nuvem
        ? <button onClick={sair}>Sair da conta</button>
        : <p className="suave">Modo local: os dados ficam só neste aparelho. Configure o Firebase para sincronizar.</p>}
    </>
  )
}

createRoot(document.getElementById('root')).render(<App />)
