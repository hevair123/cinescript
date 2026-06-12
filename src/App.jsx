import { useState, useEffect } from 'react'
import Header from './components/Header'
import SignSelector from './components/SignSelector'
import ChapterPicker from './components/ChapterPicker'
import ChatInterface from './components/ChatInterface'
import UpgradePrompt from './components/UpgradePrompt'
import { initUser, getUserData, isOverLimit } from './services/firebaseService'

const SCREENS = {
  SIGN: 'sign',
  CHAPTER: 'chapter',
  CHAT: 'chat',
  UPGRADE: 'upgrade',
}

export default function App() {
  const [screen, setScreen] = useState(SCREENS.SIGN)
  const [selectedSign, setSelectedSign] = useState(null)
  const [selectedChapter, setSelectedChapter] = useState(null)
  const [user, setUser] = useState(null)
  const [userData, setUserData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const u = await initUser()
        if (cancelled) return
        setUser(u)
        const data = await getUserData(u.uid)
        if (!cancelled) setUserData(data)
      } catch (err) {
        console.warn('Auth init failed:', err.message)
        setUser({ uid: 'local-user', isAnonymous: true })
        setUserData({ sessionCount: 0, tier: 'free' })
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [])

  const handleSelectSign = (sign) => {
    setSelectedSign(sign)
    setScreen(SCREENS.CHAPTER)
  }

  const handleSelectChapter = async (chapter) => {
    // Check session limit before starting chat
    if (userData && isOverLimit(userData)) {
      setSelectedChapter(chapter)
      setScreen(SCREENS.UPGRADE)
      return
    }
    setSelectedChapter(chapter)
    setScreen(SCREENS.CHAT)
  }

  const handleNewSession = async () => {
    // Refresh user data to get updated session count
    if (user) {
      try {
        const data = await getUserData(user.uid)
        setUserData(data)
      } catch {}
    }
    setSelectedChapter(null)
    setScreen(SCREENS.CHAPTER)
  }

  const handleReset = () => {
    setSelectedSign(null)
    setSelectedChapter(null)
    setScreen(SCREENS.SIGN)
  }

  const handleDismissUpgrade = () => {
    setScreen(SCREENS.CHAPTER)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-cosmos-950 flex items-center justify-center">
        <div className="text-center">
          <div className="text-gold-400 text-3xl mb-3 animate-pulse">✦</div>
          <p className="text-cosmos-400 text-sm">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-cosmos-950 flex flex-col">
      <Header
        sign={selectedSign}
        chapter={screen === SCREENS.CHAT ? selectedChapter : null}
        onReset={handleReset}
      />

      <main className="flex-1 flex flex-col">
        {screen === SCREENS.SIGN && (
          <SignSelector onSelect={handleSelectSign} />
        )}

        {screen === SCREENS.CHAPTER && selectedSign && (
          <ChapterPicker
            sign={selectedSign}
            onSelect={handleSelectChapter}
            onBack={() => setScreen(SCREENS.SIGN)}
          />
        )}

        {screen === SCREENS.CHAT && selectedSign && selectedChapter && (
          <ChatInterface
            key={`${selectedSign.id}-${selectedChapter.id}-${Date.now()}`}
            sign={selectedSign}
            chapter={selectedChapter}
            user={user}
            onNewSession={handleNewSession}
          />
        )}

        {screen === SCREENS.UPGRADE && (
          <UpgradePrompt
            sign={selectedSign}
            onDismiss={handleDismissUpgrade}
          />
        )}
      </main>
    </div>
  )
}
