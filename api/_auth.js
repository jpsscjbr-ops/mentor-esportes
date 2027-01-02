// Só o e-mail autorizado usa as funções que gastam a cota do Gemini.
export async function autorizado(req) {
  const idToken = (req.headers.authorization || '').replace('Bearer ', '')
  const conta = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${process.env.VITE_FIREBASE_API_KEY}`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken }) },
  ).then((r) => r.json())
  const u = conta.users?.[0]
  return Boolean(u?.emailVerified && process.env.ALLOWED_EMAIL.toLowerCase().split(',').map((e) => e.trim()).includes(u.email.toLowerCase()))
}
