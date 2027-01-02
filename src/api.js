// Endereço das funções /api. No site é o mesmo domínio (vazio); no aplicativo
// instalado aponta para a Vercel (VITE_API_BASE definido na compilação).
export const API = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '')
