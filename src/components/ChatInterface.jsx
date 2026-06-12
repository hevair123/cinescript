import { useState, useEffect, useRef, useCallback } from 'react'
import { buildSystemPrompt } from '../prompts/signs'
import { streamCompletion } from '../services/openRouterService'
import { saveSession } from '../services/firebaseService'

const PHASE_LABELS = {
  1: 'Discovery',
  2: 'Exploration',
  3: 'Action Plan',
}

const PHASE_COLORS = {
  1: 'text-blue-400',
  2: 'text-purple-400',
  3: 'text-gold-400',
}

// How many user messages complete each phase
const PHASE_1_LIMIT = 3
const PHASE_2_LIMIT = 6

export default function ChatInterface({ sign, chapter, user, onNewSession }) {
  const [displayMessages, setDisplayMessages] = useState([])
  const [conversationHistory, setConversationHistory] = useState([])
  const [streamingContent, setStreamingContent] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [userTurnCount, setUserTurnCount] = useState(0)
  const [currentPhase, setCurrentPhase] = useState(1)
  const [sessionComplete, setSessionComplete] = useState(false)
  const [sessionSaved, setSessionSaved] = useState(false)
  const [inputValue, setInputValue] = useState('')
  const [error, setError] = useState(null)

  const streamingRef = useRef('')
  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [displayMessages, streamingContent, scrollToBottom])

  const callAI = useCallback(async (history, phase) => {
    setIsStreaming(true)
    setError(null)
    streamingRef.current = ''
    setStreamingContent('')

    const systemPrompt = buildSystemPrompt(sign, chapter, phase)
    const apiMessages = [{ role: 'system', content: systemPrompt }, ...history]

    await streamCompletion({
      messages: apiMessages,
      phase,
      onToken: (token) => {
        streamingRef.current += token
        setStreamingContent(streamingRef.current)
      },
      onComplete: (fullText) => {
        const assistantMsg = { role: 'assistant', content: fullText }
        setConversationHistory((prev) => [...prev, assistantMsg])
        setDisplayMessages((prev) => [...prev, { ...assistantMsg, key: Date.now() }])
        setStreamingContent('')
        setIsStreaming(false)

        if (phase === 3) {
          setSessionComplete(true)
          persistSession(fullText)
        }
      },
      onError: (err) => {
        setIsStreaming(false)
        if (err.message === 'OPENROUTER_KEY_MISSING') {
          setError('missing_key')
        } else {
          setError('api_error')
          setDisplayMessages((prev) => [
            ...prev,
            {
              role: 'assistant',
              content: 'Something went wrong connecting to the AI. Please check your API key and try again.',
              isError: true,
              key: Date.now(),
            },
          ])
        }
      },
    })
  }, [sign, chapter])

  // Start the session on mount
  useEffect(() => {
    const initHistory = [{ role: 'user', content: 'Start the coaching session.' }]
    setConversationHistory(initHistory)
    callAI(initHistory, 1)
  }, [callAI])

  const persistSession = async (phase3Response) => {
    if (!user || sessionSaved) return
    setSessionSaved(true)
    await saveSession(user.uid, {
      sign: sign.id,
      chapter: chapter.id,
      messages: displayMessages.map(({ role, content }) => ({ role, content })),
      phase3Response,
    })
  }

  const handleSend = async () => {
    const text = inputValue.trim()
    if (!text || isStreaming || sessionComplete) return

    setInputValue('')

    const newUserCount = userTurnCount + 1
    setUserTurnCount(newUserCount)

    // Determine phase for the AI's response
    let responsePhase = currentPhase
    if (newUserCount >= PHASE_2_LIMIT && currentPhase < 3) {
      responsePhase = 3
      setCurrentPhase(3)
    } else if (newUserCount >= PHASE_1_LIMIT && currentPhase < 2) {
      responsePhase = 2
      setCurrentPhase(2)
    }

    const userMsg = { role: 'user', content: text }
    const updatedHistory = [...conversationHistory, userMsg]
    setConversationHistory(updatedHistory)
    setDisplayMessages((prev) => [...prev, { ...userMsg, key: Date.now() }])

    await callAI(updatedHistory, responsePhase)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const phaseComplete = (phase) => {
    if (phase === 1) return userTurnCount >= PHASE_1_LIMIT
    if (phase === 2) return userTurnCount >= PHASE_2_LIMIT
    return sessionComplete
  }

  if (error === 'missing_key') {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="max-w-md text-center">
          <div className="text-4xl mb-4">🔑</div>
          <h3 className="text-cosmos-50 font-semibold text-lg mb-2">OpenRouter Key Missing</h3>
          <p className="text-cosmos-300 text-sm mb-4">
            Add your <code className="bg-cosmos-700 px-1.5 py-0.5 rounded text-gold-300">VITE_OPENROUTER_KEY</code> to a{' '}
            <code className="bg-cosmos-700 px-1.5 py-0.5 rounded text-gold-300">.env</code> file in the project root.
          </p>
          <p className="text-cosmos-400 text-xs">
            Get your key at openrouter.ai
          </p>
          <button
            onClick={onNewSession}
            className="mt-6 text-sm text-cosmos-300 hover:text-cosmos-100 transition-colors"
          >
            ← Go back
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col max-w-3xl mx-auto w-full px-4 pb-4">
      {/* Phase progress bar */}
      <div className="py-3 flex items-center justify-center gap-6">
        {[1, 2, 3].map((phase) => (
          <div key={phase} className="flex items-center gap-1.5">
            <div
              className={`phase-dot transition-all duration-500 ${
                currentPhase === phase
                  ? 'bg-gold-400 scale-125'
                  : phaseComplete(phase)
                  ? 'bg-cosmos-400'
                  : 'bg-cosmos-700'
              }`}
            />
            <span
              className={`text-xs font-medium transition-colors duration-300 ${
                currentPhase === phase
                  ? PHASE_COLORS[phase]
                  : phaseComplete(phase)
                  ? 'text-cosmos-400'
                  : 'text-cosmos-600'
              }`}
            >
              {PHASE_LABELS[phase]}
            </span>
          </div>
        ))}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 py-2 min-h-0">
        {displayMessages.map((msg, idx) => (
          <div
            key={msg.key ?? idx}
            className={`fade-in-up flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.role === 'assistant' && (
              <div className="w-7 h-7 rounded-full bg-cosmos-700 flex items-center justify-center text-sm flex-shrink-0 mr-2 mt-1">
                {sign.symbol}
              </div>
            )}
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                msg.role === 'user'
                  ? 'bg-cosmos-600 text-cosmos-50 rounded-br-sm'
                  : msg.isError
                  ? 'bg-red-950/50 border border-red-800/50 text-red-200 rounded-bl-sm'
                  : 'bg-cosmos-800 border border-cosmos-700/50 text-cosmos-100 rounded-bl-sm'
              }`}
            >
              {msg.content}
            </div>
          </div>
        ))}

        {/* Streaming message */}
        {isStreaming && (
          <div className="fade-in-up flex justify-start">
            <div className="w-7 h-7 rounded-full bg-cosmos-700 flex items-center justify-center text-sm flex-shrink-0 mr-2 mt-1">
              {sign.symbol}
            </div>
            <div className="max-w-[80%] rounded-2xl rounded-bl-sm px-4 py-3 text-sm leading-relaxed bg-cosmos-800 border border-cosmos-700/50 text-cosmos-100">
              {streamingContent ? (
                <span className="streaming-cursor whitespace-pre-wrap">{streamingContent}</span>
              ) : (
                <span className="flex gap-1">
                  <span className="w-1.5 h-1.5 bg-cosmos-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-1.5 h-1.5 bg-cosmos-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-1.5 h-1.5 bg-cosmos-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </span>
              )}
            </div>
          </div>
        )}

        {/* Session complete banner */}
        {sessionComplete && (
          <div className="fade-in-up mx-auto max-w-sm text-center py-6">
            <div className="text-gold-400 text-2xl mb-2">✦</div>
            <p className="text-cosmos-200 text-sm font-medium mb-1">Session Complete</p>
            <p className="text-cosmos-400 text-xs mb-4">Your coaching session has been saved.</p>
            <button
              onClick={onNewSession}
              className="text-sm bg-gold-500 hover:bg-gold-400 text-cosmos-950 font-semibold px-5 py-2 rounded-full transition-colors"
            >
              Start New Session
            </button>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      {!sessionComplete && (
        <div className="pt-3 border-t border-cosmos-700/50">
          <div className="flex gap-2 items-end">
            <textarea
              ref={inputRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={isStreaming ? 'Coach is responding...' : 'Your response...'}
              disabled={isStreaming}
              rows={1}
              className="flex-1 bg-cosmos-800 border border-cosmos-700/50 rounded-xl px-4 py-3 text-sm text-cosmos-100 placeholder-cosmos-500 focus:outline-none focus:border-cosmos-500 resize-none disabled:opacity-50 transition-colors"
              style={{ minHeight: '48px', maxHeight: '120px' }}
              onInput={(e) => {
                e.target.style.height = 'auto'
                e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px'
              }}
            />
            <button
              onClick={handleSend}
              disabled={!inputValue.trim() || isStreaming}
              className="w-11 h-11 rounded-xl bg-gold-500 hover:bg-gold-400 disabled:bg-cosmos-700 disabled:text-cosmos-500 text-cosmos-950 font-bold flex items-center justify-center transition-all flex-shrink-0 text-lg"
            >
              ↑
            </button>
          </div>
          <p className="text-cosmos-600 text-xs text-center mt-2">
            Phase {currentPhase} of 3 · {PHASE_LABELS[currentPhase]}
            {currentPhase < 3 && (
              <span> · {
                currentPhase === 1
                  ? `${Math.max(0, PHASE_1_LIMIT - userTurnCount)} responses until Phase 2`
                  : `${Math.max(0, PHASE_2_LIMIT - userTurnCount)} responses until Action Plan`
              }</span>
            )}
          </p>
        </div>
      )}
    </div>
  )
}
