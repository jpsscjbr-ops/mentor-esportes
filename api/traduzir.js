// Função da Vercel: traduz UM exercício do catálogo com o Gemini. Só o e-mail autorizado usa.
import { gerarJSON, msgErro } from './_ia.js'
import { BASE_EXERCICIOS } from '../src/dados.js'
import { cors } from './_cors.js'

export default async function handler(req, res) {
  if (cors(req, res)) return
  if (req.method !== 'POST') return res.status(405).json({ erro: 'use POST' })
  const {
    GEMINI_API_KEY, ALLOWED_EMAIL, VITE_FIREBASE_API_KEY,
    GEMINI_MODEL = 'gemini-3.5-flash-lite',
  } = process.env
  if (!(GEMINI_API_KEY || process.env.GROQ_API_KEY) || !ALLOWED_EMAIL || !VITE_FIREBASE_API_KEY) {
    return res.status(500).json({ erro: 'variáveis de ambiente incompletas na Vercel' })
  }

  try {
    const idToken = (req.headers.authorization || '').replace('Bearer ', '')
    const conta = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${VITE_FIREBASE_API_KEY}`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken }) },
    ).then((r) => r.json())
    const usuario = conta.users?.[0]
    if (!usuario?.emailVerified || usuario.email.toLowerCase() !== ALLOWED_EMAIL.toLowerCase()) {
      return res.status(403).json({ erro: 'acesso não autorizado' })
    }

    // O texto vem sempre do catálogo, nunca do navegador. Aceita até 12 ids por chamada (poupa cota).
    const ids = [...new Set(Array.isArray(req.body?.ids) ? req.body.ids : [req.body?.id])].slice(0, 12)
    const catalogo = await fetch(`${BASE_EXERCICIOS}dist/exercises.json`).then((r) => r.json())
    const lista = ids.map((id) => catalogo.find((e) => e.id === id)).filter(Boolean)
    if (!lista.length) return res.status(404).json({ erro: 'exercício não encontrado' })

    const saida = await gerarJSON('Traduza para português do Brasil, com termos usados em academias. Responda só JSON no formato {"itens": [{"id": string, "nome": string, "passos": string[]}]}, um item por exercício, mantendo o id.\n' + JSON.stringify(lista.map((e) => ({ id: e.id, nome: e.name, passos: e.instructions }))), [GEMINI_MODEL])
    const ok = (x) => x && typeof x.nome === 'string' && Array.isArray(x.passos) && x.passos.every((p) => typeof p === 'string')
    const itens = (saida.itens || []).filter((x) => lista.some((e) => e.id === x.id) && ok(x))
    if (!itens.length) return res.status(502).json({ erro: 'resposta inválida da IA' })
    const mapa = Object.fromEntries(itens.map((x) => [x.id, { nome: x.nome, passos: x.passos }]))
    // Compatível com chamada de um id só.
    return res.status(200).json(req.body?.id && !req.body?.ids ? mapa[req.body.id] || {} : { traducoes: mapa })
  } catch (e) {
    console.error(e)
    return res.status(502).json({ erro: msgErro(e, 'falha na tradução') })
  }
}
