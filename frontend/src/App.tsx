import { useMemo, useState } from "react"
import { sendChatMessage } from "./api/keystoneClient"
import { ChatPanel } from "./components/ChatPanel"
import { DisplayPanel } from "./components/DisplayPanel"
import type { ChatMessage, ConversationTurn } from "./types"

const DEFAULT_SPACE = import.meta.env.VITE_KEYSTONE_SPACE ?? "ethereum"

function nowIso() {
  return new Date().toISOString()
}

function messageId(prefix: string) {
  if (typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID()}`
  }

  return `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2)}`
}

export function App() {
  const [space] = useState(DEFAULT_SPACE)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [turns, setTurns] = useState<ConversationTurn[]>([])
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null)
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const displayTurns = useMemo(() => turns.slice(-6), [turns])

  async function handleSubmit(message: string) {
    const createdAt = nowIso()
    setError(null)
    setIsSending(true)
    setMessages((current) => [...current, { id: messageId("user"), role: "user", content: message, createdAt }])

    try {
      const response = await sendChatMessage({ space, message })
      const tutorMessage: ChatMessage = {
        id: messageId("tutor"),
        role: "tutor",
        content: response.tutorAnswer,
        createdAt: nowIso(),
        turnId: response.turnId,
        threadId: response.threadId,
      }
      setMessages((current) => [...current, tutorMessage])
      setTurns((current) => [
        ...current,
        {
          turnId: response.turnId,
          threadId: response.threadId,
          question: message,
          answer: response.tutorAnswer,
          createdAt,
        },
      ])
      setActiveThreadId(response.threadId)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Keystone request failed")
    } finally {
      setIsSending(false)
    }
  }

  return (
    <main className="app-shell">
      <DisplayPanel space={space} activeThreadId={activeThreadId} turns={displayTurns} />
      <ChatPanel messages={messages} isSending={isSending} error={error} onSubmit={handleSubmit} />
    </main>
  )
}
