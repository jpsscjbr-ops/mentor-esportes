// Dados: Firebase quando as variáveis VITE_FIREBASE_* existem; senão, só neste aparelho.
import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signInWithCredential, signOut, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth'
import { doc, getDoc, initializeFirestore, persistentLocalCache, setDoc } from 'firebase/firestore'

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}
export const nuvem = Boolean(config.apiKey && config.projectId)

let auth, db
if (nuvem) {
  const app = initializeApp(config)
  auth = getAuth(app)
  db = initializeFirestore(app, { localCache: persistentLocalCache(), ignoreUndefinedProperties: true })
}

export function observarUsuario(callback) {
  if (nuvem) return onAuthStateChanged(auth, callback)
  callback({ uid: 'local' })
  return () => {}
}
export const noApp = Boolean(globalThis.Capacitor?.isNativePlatform?.())
// No aplicativo o Google abre pela tela nativa; o resultado entra no mesmo Firebase do site.
export async function entrar() {
  if (!noApp) return signInWithPopup(auth, new GoogleAuthProvider())
  const r = await globalThis.Capacitor.Plugins.FirebaseAuthentication.signInWithGoogle()
  return signInWithCredential(auth, GoogleAuthProvider.credential(r.credential?.idToken, r.credential?.accessToken))
}
export const entrarEmail = (email, senha) => signInWithEmailAndPassword(auth, email, senha)
export const criarConta = (email, senha) => createUserWithEmailAndPassword(auth, email, senha)
export const redefinirSenha = (email) => sendPasswordResetEmail(auth, email)
export const sair = () => signOut(auth)
export const token = () => auth?.currentUser?.getIdToken()

const chaveLocal = (nome) => `mentor:${nome}`

export async function carregar(uid, nome) {
  if (!nuvem) return JSON.parse(localStorage.getItem(chaveLocal(nome)) || 'null')
  // Lembra o que ainda não existia, para o app abrir offline mesmo assim.
  const vazio = `mentor:vazio:${uid}:${nome}`
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'dados', nome))
    if (snap.exists()) localStorage.removeItem(vazio)
    else localStorage.setItem(vazio, '1')
    return snap.exists() ? snap.data() : null
  } catch (e) {
    if (localStorage.getItem(vazio)) return null
    throw e
  }
}

// merge=true acrescenta campos sem apagar os demais.
// Offline, a promessa do Firestore só resolve ao sincronizar: não bloqueie a tela nela.
export async function salvar(uid, nome, valor, merge = false) {
  if (!nuvem) {
    const base = merge ? await carregar(uid, nome) : null
    localStorage.setItem(chaveLocal(nome), JSON.stringify({ ...base, ...valor }))
    return
  }
  // Campos undefined (ex.: exercício sem id) fazem o Firestore recusar o documento inteiro.
  await setDoc(doc(db, 'users', uid, 'dados', nome), JSON.parse(JSON.stringify(valor)), { merge })
}
