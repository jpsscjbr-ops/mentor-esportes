import { createRoot } from 'react-dom/client'
import '@capacitor-firebase/authentication' // registra o plugin de login nativo
import '../../src/main.jsx'
import Atualizador from './Atualizador.jsx'

createRoot(document.getElementById('atualizacao')).render(<Atualizador />)
