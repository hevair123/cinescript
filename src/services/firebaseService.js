import { initializeApp } from 'firebase/app'
import {
  getAuth,
  signInAnonymously as fbSignInAnonymously,
  onAuthStateChanged,
} from 'firebase/auth'
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  addDoc,
  collection,
  serverTimestamp,
  updateDoc,
  increment,
} from 'firebase/firestore'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

const FREE_SESSION_LIMIT = 3
let app, auth, db
let firebaseReady = false

try {
  if (firebaseConfig.apiKey && firebaseConfig.apiKey !== 'your_firebase_api_key') {
    app = initializeApp(firebaseConfig)
    auth = getAuth(app)
    db = getFirestore(app)
    firebaseReady = true
  }
} catch (err) {
  console.warn('Firebase init failed — running in local mode:', err.message)
}

// --- Auth ---

export async function initUser() {
  if (!firebaseReady) {
    return { uid: 'local-user', isAnonymous: true }
  }

  return new Promise((resolve, reject) => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      unsub()
      if (user) {
        resolve(user)
      } else {
        try {
          const cred = await fbSignInAnonymously(auth)
          resolve(cred.user)
        } catch (err) {
          reject(err)
        }
      }
    })
  })
}

// --- User data ---

export async function getUserData(uid) {
  if (!firebaseReady) {
    const stored = localStorage.getItem('pbts_session_count')
    return {
      sessionCount: stored ? parseInt(stored, 10) : 0,
      tier: 'free',
    }
  }

  try {
    const ref = doc(db, 'users', uid)
    const snap = await getDoc(ref)
    if (!snap.exists()) {
      await setDoc(ref, {
        sessionCount: 0,
        tier: 'free',
        createdAt: serverTimestamp(),
      })
      return { sessionCount: 0, tier: 'free' }
    }
    return snap.data()
  } catch (err) {
    console.warn('getUserData failed:', err.message)
    return { sessionCount: 0, tier: 'free' }
  }
}

export function isOverLimit(userData) {
  return userData.tier !== 'premium' && userData.sessionCount >= FREE_SESSION_LIMIT
}

// --- Session saving ---

export async function saveSession(uid, sessionData) {
  if (!firebaseReady) {
    const current = parseInt(localStorage.getItem('pbts_session_count') ?? '0', 10)
    localStorage.setItem('pbts_session_count', String(current + 1))
    return
  }

  try {
    const userRef = doc(db, 'users', uid)
    const sessionsRef = collection(db, 'users', uid, 'sessions')

    await addDoc(sessionsRef, {
      sign: sessionData.sign,
      chapter: sessionData.chapter,
      messages: sessionData.messages,
      phase3Response: sessionData.phase3Response ?? '',
      createdAt: serverTimestamp(),
    })

    await updateDoc(userRef, { sessionCount: increment(1) })
  } catch (err) {
    console.warn('saveSession failed:', err.message)
  }
}

export { FREE_SESSION_LIMIT }
