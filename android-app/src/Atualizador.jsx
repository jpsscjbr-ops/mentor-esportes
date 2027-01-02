// Atualização dentro do aplicativo: compara a versão instalada com a maior
// release "mentor-vN" do repositório público e baixa o APK por um plugin nativo.
import { useCallback, useEffect, useState } from 'react'
import { Capacitor, registerPlugin } from '@capacitor/core'

const REPO = 'jpsscjbr-ops/site-progrma'
const PREFIXO = 'mentor'
const ARQUIVO = 'mentor.apk'
const VERSAO = Number(import.meta.env.VITE_APP_VERSION) || 0
const ApkUpdater = registerPlugin('ApkUpdater')

async function buscarMaisNova() {
  const r = await fetch(`https://api.github.com/repos/${REPO}/releases?per_page=30`, { headers: { Accept: 'application/vnd.github+json' } })
  if (!r.ok) throw new Error(`GitHub ${r.status}`)
  let melhor = null
  for (const rel of await r.json()) {
    const m = new RegExp(`^${PREFIXO}-v(\\d+)$`).exec(rel.tag_name || '')
    const asset = (rel.assets || []).find((a) => a.name === ARQUIVO)
    if (m && asset && (!melhor || Number(m[1]) > melhor.n)) melhor = { n: Number(m[1]), url: asset.browser_download_url }
  }
  return melhor
}

// Só age dentro do aplicativo instalado.
export default function Atualizador() {
  return Capacitor.isNativePlatform() ? <Banner /> : null
}

function Banner() {
  const [nova, setNova] = useState(null)
  const [pct, setPct] = useState(null) // null = parado; -1 = tamanho desconhecido
  const [erro, setErro] = useState('')

  const checar = useCallback(async () => {
    try {
      const m = await buscarMaisNova()
      if (m && m.n > VERSAO) setNova(m)
    } catch { /* sem internet: tenta na próxima */ }
  }, [])

  useEffect(() => {
    checar()
    const ao = () => { if (document.visibilityState === 'visible') checar() }
    document.addEventListener('visibilitychange', ao)
    const h = ApkUpdater.addListener('progresso', (e) => setPct(e.percent))
    return () => { document.removeEventListener('visibilitychange', ao); h.then((x) => x.remove()) }
  }, [checar])

  async function atualizar() {
    setErro('')
    setPct(0)
    try {
      await ApkUpdater.baixarEInstalar({ url: nova.url })
    } catch (e) {
      setPct(null)
      setErro(e.message === 'PERMISSAO'
        ? 'Ative "Permitir desta fonte" na tela que abriu, volte e toque em Atualizar de novo.'
        : `Não foi possível atualizar: ${e.message}`)
    }
  }

  return (
    <>
      {nova && (
        <div role="status" style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 1000, padding: 'calc(10px + env(safe-area-inset-top)) 14px 12px', background: '#0f172a', color: '#fff', boxShadow: '0 6px 20px rgb(0 0 0 / .35)', fontSize: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ flex: 1 }}>Nova versão disponível (v{nova.n})</span>
            <button onClick={atualizar} disabled={pct !== null} style={{ background: '#ea580c', color: '#fff', border: 0, borderRadius: 10, padding: '8px 14px', fontWeight: 700 }}>
              {pct === null ? 'Atualizar' : 'Baixando…'}
            </button>
            {pct === null && <button onClick={() => setNova(null)} aria-label="Fechar" style={{ background: 'transparent', color: '#94a3b8', border: 0, fontSize: 18 }}>✕</button>}
          </div>
          {pct !== null && (
            <div style={{ marginTop: 8, height: 6, borderRadius: 3, background: '#334155', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: pct >= 0 ? `${pct}%` : '40%', background: '#f97316', transition: 'width .2s' }} />
            </div>
          )}
          {erro && <p style={{ margin: '8px 0 0', color: '#fed7aa' }}>{erro}</p>}
        </div>
      )}
      <span style={{ position: 'fixed', right: 8, bottom: 'calc(68px + env(safe-area-inset-bottom))', zIndex: 5, fontSize: 10, color: '#94a3b8', pointerEvents: 'none' }}>
        v{VERSAO}
      </span>
    </>
  )
}
