import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { carregar, criarConta, entrar, entrarEmail, noApp, redefinirSenha, nuvem, observarUsuario, sair, salvar } from './store'
import { LOCAIS_PADRAO, MUSCULOS } from './dados'
import { catalogo } from './Exercicios'
import { recuperacao } from './analise'
import Perfil from './Perfil'
import Triagem from './Triagem'
import Equipamentos from './Equipamentos'
import Exercicios from './Exercicios'
import Treino from './Treino'
import Plano from './Plano'
import Ciencia from './Ciencia'
import Atividade from './Atividade'
import Backup from './Backup'
import '@fontsource-variable/inter'
import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/barlow-condensed/latin-700.css'
import './estilo.css'

const NOMES = ['perfil', 'triagem', 'equipamentos', 'traducoes', 'treino', 'historico', 'plano', 'fichas']
const ABAS = [['', 'Início'], ['plano', 'Plano'], ['treino', 'Treino'], ['atividade', 'Atividade'], ['exercicios', 'Catálogo'], ['equipamentos', 'Aparelhos'], ['perfil', 'Perfil']]

const rotaAtual = () => window.location.hash.slice(2)

function Login({ erro, setErro }) {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [novo, setNovo] = useState(false)
  const [aviso, setAviso] = useState('')
  const msg = (e) => ({
    'auth/invalid-credential': 'E-mail ou senha incorretos.',
    'auth/email-already-in-use': 'Este e-mail já tem conta. Toque em "Já tenho conta".',
    'auth/weak-password': 'Use uma senha com pelo menos 6 caracteres.',
    'auth/invalid-email': 'E-mail inválido.',
    'auth/operation-not-allowed': 'Login por e-mail não está ativado no Firebase.',
    'auth/network-request-failed': 'Sem conexão com a internet.',
  }[e.code] || e.message)
  const enviar = (ev) => {
    ev.preventDefault()
    setErro(''); setAviso('')
    ;(novo ? criarConta : entrarEmail)(email.trim(), senha).catch((e) => setErro(msg(e)))
  }
  const esqueci = () => {
    if (!email.trim()) return setErro('Digite o e-mail para receber o link de nova senha.')
    redefinirSenha(email.trim()).then(() => { setErro(''); setAviso('Enviamos um link de nova senha para o seu e-mail.') }).catch((e) => setErro(msg(e)))
  }
  return (
    <div className="centro">
      <div className="logo grande">MENTOR<i>/</i>ESPORTES</div>
      <p className="suave">Seu treinador de bolso</p>
      {!noApp && (
        <button className="primario" onClick={() => entrar().catch((e) => setErro(e.message))}>
          Entrar com Google
        </button>
      )}
      {nuvem && (
        <form onSubmit={enviar} style={{ display: 'grid', gap: 8, width: '100%', maxWidth: 340 }}>
          <input type="email" placeholder="E-mail" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input type="password" placeholder="Senha" autoComplete={novo ? 'new-password' : 'current-password'} value={senha} onChange={(e) => setSenha(e.target.value)} required minLength={6} />
          <button className={noApp ? 'primario' : ''} type="submit">{novo ? 'Criar conta' : 'Entrar com e-mail'}</button>
          <button type="button" onClick={() => { setNovo(!novo); setErro('') }}>{novo ? 'Já tenho conta' : 'Criar conta'}</button>
          {!novo && <button type="button" onClick={esqueci}>Esqueci a senha</button>}
        </form>
      )}
      {aviso && <p className="suave">{aviso}</p>}
      {erro && <p className="alerta">{erro}</p>}
    </div>
  )
}

function App() {
  const [usuario, setUsuario] = useState(undefined)
  const [dados, setDados] = useState(null)
  const [erro, setErro] = useState('')
  const [rota, setRota] = useState(rotaAtual)

  useEffect(() => observarUsuario((u) => { setDados(null); setUsuario(u) }), [])
  useEffect(() => {
    const mudar = () => {
      const trocar = () => { flushSync(() => setRota(rotaAtual())); window.scrollTo(0, 0) }
      // Transição suave entre telas (navegadores com View Transitions); nos demais, troca direta.
      if (document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(trocar)
      else trocar()
    }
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
  if (!usuario) return <Login erro={erro} setErro={setErro} />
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
        {telas[rota] || <Inicio dados={dados} gravar={props.gravar} />}
      </main>
      <nav>
        {ABAS.map(([id, nome]) => (
          <a key={id} href={`#/${id}`} className={rota === id ? 'ativa' : ''} aria-current={rota === id ? 'page' : undefined}>
            <span className="ico"><Icone nome={id} /></span>{nome}
          </a>
        ))}
      </nav>
    </>
  )
}

const ICONES = {
  '': 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
  plano: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  treino: 'M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11',
  atividade: 'M3 12h4l2-6 4 12 2-6h6',
  exercicios: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  equipamentos: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 5v4M6 15v4',
  perfil: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 4-6 8-6s8 2 8 6',
}
function Icone({ nome }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONES[nome]} />
    </svg>
  )
}

const INICIAL_DIA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']
function Inicio({ dados, gravar }) {
  const [tema, setTema] = useState(() => { try { return localStorage.getItem('mentor:tema') || '' } catch { return '' } })
  const [catalogoLista, setCatalogoLista] = useState([])
  useEffect(() => { catalogo().then(setCatalogoLista).catch(() => {}) }, [])
  const chave = (d) => d.toLocaleDateString('sv')
  const dias = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return d })
  const sessoes = Object.values(dados.historico)
  const semana = sessoes.filter((s) => s.data >= chave(dias[0]))
  const series = semana.flatMap((s) => s.itens).filter((i) => i.tipo === 'cardio').map((i) => i.series[0] || {})
  const min = Math.round(series.reduce((n, s) => n + (+s.min || 0), 0))
  const km = +series.reduce((n, s) => n + (+s.km || 0), 0).toFixed(1)
  const abrev = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'][new Date().getDay()]
  const sessaoHoje = dados.plano.atual?.sessoes.find((s) => s.dia === abrev)
  const itens = dados.equipamentos.locais.reduce((n, l) => n + l.itens.length, 0)
  const passos = [
    ['perfil', 'Perfil e objetivo', Boolean(dados.perfil), 'Preencher'],
    ['triagem', 'Triagem de saúde', Boolean(dados.triagem), 'Responder'],
    ['equipamentos', 'Equipamentos disponíveis', itens > 0, 'Informar'],
  ].filter((p) => !p[2])
  return (
    <>
      <section className="hero">
        <div className="logo">MENTOR<i>/</i>ESPORTES</div>
        <div className="kpis">
          <div><b className="num">{semana.length}</b><span>sessões em 7 dias</span></div>
          <div><b className="num">{min}</b><span>min de cardio</span></div>
          <div><b className="num">{km}</b><span>km</span></div>
        </div>
        <div className="semana">
          {dias.map((d) => (
            <div key={chave(d)} className={`dia${sessoes.some((s) => s.data === chave(d)) ? ' feito' : ''}${chave(d) === chave(new Date()) ? ' hoje' : ''}`}>
              <span className="ponto" /><small>{INICIAL_DIA[d.getDay()]}</small>
            </div>
          ))}
        </div>
      </section>
      {dados.triagem?.alerta && !dados.triagem.liberado && (
        <p className="alerta">Sua triagem indica que você deve passar por avaliação médica antes de treinar com intensidade.</p>
      )}
      {sessaoHoje && (
        <a href="#/plano" className="cartao destaque">
          <small>HOJE NO PLANO</small>
          <strong className="num">{sessaoHoje.titulo || 'Treino do dia'}</strong>
        </a>
      )}
      <div className="grade">
        <a href="#/treino" className="acao">Treino<small>musculação e cardio</small></a>
        <a href="#/atividade" className="acao">Sessão<small>corrida, caminhada…</small></a>
      </div>
      {passos.length > 0 && <h2>Para começar</h2>}
      {passos.map(([rota, nome, , acao]) => (
        <a key={rota} href={`#/${rota}`} className="cartao linha"><span>{nome}</span><strong>{acao}</strong></a>
      ))}
      {catalogoLista.length > 0 && Object.keys(dados.historico).length > 0 && (() => {
        const rec = recuperacao(Object.values(dados.historico), catalogoLista, chave(new Date()), dados.traducoes)
        const lista = Object.entries(rec).sort((a, b) => a[1] - b[1]).slice(0, 8)
        return (
          <>
            <h2>Recuperação dos músculos</h2>
            <div className="cartao">
              <div className="rec">
                {lista.map(([m, p]) => (
                  <div key={m}><span>{MUSCULOS[m]} · {p}%</span><span className="barra"><i className={p >= 85 ? '' : p >= 50 ? 'medio' : 'baixo'} style={{ width: `${p}%` }} /></span></div>
                ))}
              </div>
              <p className="suave">Estimativa pelas séries dos últimos 4 dias; não é medição.</p>
            </div>
          </>
        )
      })()}
      <a href="#/ciencia" className="cartao linha"><span>Ciência: regras e estudos</span><strong>Abrir</strong></a>
      <h2>Aparência</h2>
      <div className="temas">
        {[['', 'Automático'], ['claro', 'Claro'], ['escuro', 'Escuro']].map(([t, nome]) => (
          <button key={t} className={tema === t ? 'marcada' : ''} aria-pressed={tema === t} onClick={() => { setTema(t); try { localStorage.setItem('mentor:tema', t) } catch { /* ok */ } aplicarTema(t) }}>{nome}</button>
        ))}
      </div>
      <Backup dados={dados} gravar={gravar} />
      {nuvem && <button onClick={sair}>Sair da conta</button>}
      {!nuvem && <p className="suave">Modo local: os dados ficam só neste aparelho. Configure o Firebase para sincronizar.</p>}
    </>
  )
}

const aplicarTema = (t) => { if (t === 'claro' || t === 'escuro') document.documentElement.dataset.tema = t; else delete document.documentElement.dataset.tema }
try { aplicarTema(localStorage.getItem('mentor:tema')) } catch { /* sem armazenamento */ }

createRoot(document.getElementById('root')).render(<App />)

// Efeito de toque (ondulação) nos botões e atalhos, como nos apps Material.
document.addEventListener('pointerdown', (e) => {
  const alvo = e.target.closest?.('button, a.acao, a.cartao, label.botao, nav a')
  if (!alvo || alvo.disabled || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const r = alvo.getBoundingClientRect()
  const d = Math.max(r.width, r.height) * 2
  const onda = document.createElement('span')
  onda.className = 'onda'
  onda.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`
  alvo.append(onda)
  onda.addEventListener('animationend', () => onda.remove())
}, { passive: true })
