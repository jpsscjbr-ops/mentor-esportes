// Função da Vercel: traduz UM exercício do catálogo com o Gemini. Só o e-mail autorizado usa.
import { gerarJSON, msgErro } from './_ia.js'
import { BASE_EXERCICIOS } from '../src/dados.js'

export default async function handler(req, res) {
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

    // O texto vem sempre do catálogo, nunca do navegador.
    const catalogo = await fetch(`${BASE_EXERCICIOS}dist/exercises.json`).then((r) => r.json())
    const ex = catalogo.find((e) => e.id === req.body?.id)
    if (!ex) return res.status(404).json({ erro: 'exercício não encontrado' })

    const saida = await gerarJSON('Traduza para português do Brasil, com termos usados em academias. Responda só JSON no formato {"nome": string, "passos": string[]}.\n' + JSON.stringify({ nome: ex.name, passos: ex.instructions }), [GEMINI_MODEL])
    if (typeof saida.nome !== 'string' || !Array.isArray(saida.passos) || !saida.passos.every((p) => typeof p === 'string')) {
      return res.status(502).json({ erro: 'resposta inválida da IA' })
    }
    return res.status(200).json({ nome: saida.nome, passos: saida.passos })
  } catch (e) {
    console.error(e)
    return res.status(502).json({ erro: msgErro(e, 'falha na tradução') })
  }
}
