// Permite que o aplicativo instalado (origem https://localhost) chame estas funções.
const ORIGENS = ['https://localhost', 'http://localhost', 'capacitor://localhost']
export function cors(req, res) {
  const o = req.headers.origin
  if (ORIGENS.includes(o)) {
    res.setHeader('Access-Control-Allow-Origin', o)
    res.setHeader('Vary', 'Origin')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  }
  if (req.method === 'OPTIONS') { res.status(204).end(); return true }
  return false
}
