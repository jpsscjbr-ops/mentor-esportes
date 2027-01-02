// Empacota o MESMO código do site (../src) para o aplicativo Android.
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const aqui = path.dirname(fileURLToPath(import.meta.url))

// O código do site fica fora desta pasta: as bibliotecas (react, firebase…)
// precisam ser procuradas no node_modules daqui, e numa única cópia.
const dependenciasDaqui = {
  name: 'dependencias-do-app',
  enforce: 'pre',
  async resolveId(id, importer, opcoes) {
    if (!importer || /^([./\0]|[a-zA-Z]:)/.test(id) || importer.startsWith(aqui + path.sep)) return null
    return this.resolve(id, path.join(aqui, 'index.html'), { ...opcoes, skipSelf: true })
  },
}

export default defineConfig({
  root: aqui,
  base: './',
  publicDir: path.resolve(aqui, '../public'),
  plugins: [dependenciasDaqui, react()],
  resolve: { dedupe: ['react', 'react-dom', 'firebase', '@firebase/app', '@firebase/auth', '@firebase/firestore'] },
  build: { outDir: 'dist', emptyOutDir: true },
  server: { fs: { allow: [path.resolve(aqui, '..')] } },
})
