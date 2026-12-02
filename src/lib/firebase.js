import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import { getAnalytics, isSupported } from 'firebase/analytics'

// Public web config (safe to ship; access is enforced by firestore.rules)
const firebaseConfig = {
  apiKey: 'AIzaSyCjkKv7zSL-MctmKP2MhOfB7yQRqd3qj34',
  authDomain: 'biz-roots.firebaseapp.com',
  projectId: 'biz-roots',
  storageBucket: 'biz-roots.firebasestorage.app',
  messagingSenderId: '28859403723',
  appId: '1:28859403723:web:b8ca7eedb8539e2142ba4e',
  measurementId: 'G-K0JBE98VZB',
}

export const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)
export const db = getFirestore(app)
export const googleProvider = new GoogleAuthProvider()

isSupported().then((ok) => ok && getAnalytics(app))
