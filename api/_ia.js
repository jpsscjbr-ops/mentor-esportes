// Escolhe o provedor de IA: Groq primeiro (rápido), Gemini como reserva. Devolve um objeto JSON.
const prazo = (fim) => AbortSignal.timeout(Math.max(1000, Math.min(25000, fim - Date.now())))

async function groq(prompt, fim) {
  const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
    body: JSON.stringify({
      model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
      temperature: 0.3,
    }),
    signal: prazo(fim),
  })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  return JSON.parse((await r.json()).choices[0].message.content)
}

async function gemini(prompt, modelo, fim) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json' } }),
    signal: prazo(fim),
  })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  return JSON.parse((await r.json()).candidates[0].content.parts.map((x) => x.text || '').join(''))
}

export async function gerarJSON(prompt, modelosGemini = []) {
  const fim = Date.now() + 50000
  const tentativas = []
  if (process.env.GROQ_API_KEY) tentativas.push(['Groq', () => groq(prompt, fim)])
  if (process.env.GEMINI_API_KEY) for (const m of modelosGemini) tentativas.push([`Gemini ${m}`, () => gemini(prompt, m, fim)])
  const falhas = []
  for (const [nome, fazer] of tentativas) {
    if (Date.now() > fim - 2000) break
    try { return await fazer() } catch (e) { falhas.push(`${nome}: ${e.name === 'TimeoutError' ? 'demorou demais' : e.message}`); console.error(nome, e) }
  }
  const erro = new Error(tentativas.length ? falhas.join(' | ') : 'nenhuma chave de IA configurada')
  erro.limite = falhas.length > 0 && falhas.every((f) => f.includes('429'))
  throw erro
}
export const msgErro = (e, padrao) => (e.limite ? 'limite gratuito da IA atingido' : (e.message || padrao).slice(0, 220))
