// Signed-in user + admin flag, shared across pages
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { auth, db, googleProvider } from './firebase.js'

export const session = $state({ user: null, isAdmin: false, ready: false })

onAuthStateChanged(auth, async (user) => {
  session.user = user
  session.isAdmin = false
  if (user) {
    // Rules only let admins read data/admins, so a successful read = admin
    try {
      const snap = await getDoc(doc(db, 'data', 'admins'))
      session.isAdmin = !!snap.data()?.emails?.includes(user.email)
    } catch {}
  }
  session.ready = true
})

export const signIn = () => signInWithPopup(auth, googleProvider).catch((e) => console.warn(e))
export const logOut = () => signOut(auth)
