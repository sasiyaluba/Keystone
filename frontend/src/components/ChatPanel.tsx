import { type FormEvent, useState } from "react"
import type { ChatMessage } from "../types"

type ChatPanelProps = {
  messages: ChatMessage[]
  isSending: boolean
  error: string | null
  onSubmit: (message: string) => void
}

export function ChatPanel({ messages, isSending, error, onSubmit }: ChatPanelProps) {
  const [draft, setDraft] = useState("")

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const message = draft.trim()
    if (!message || isSending) return
    onSubmit(message)
    setDraft("")
  }

  return (
    <section className="chat-panel" aria-label="Tutor chat">
      <header className="panel-header">
        <div>
          <p className="eyebrow">Tutor</p>
          <h2>对话</h2>
        </div>
        <span className="status-pill">{isSending ? "Thinking" : "Ready"}</span>
      </header>

      <div className="message-list" aria-live="polite">
        {messages.length === 0 ? (
          <div className="empty-state">
            <p>问一个具体问题，Keystone 会把回答连接到当前学习线程。</p>
          </div>
        ) : (
          messages.map((message) => (
            <article className={`message message-${message.role}`} key={message.id}>
              <span>{message.role === "user" ? "You" : "Tutor"}</span>
              <p>{message.content}</p>
            </article>
          ))
        )}
      </div>

      {error ? (
        <p className="error-banner" role="alert">
          {error}
        </p>
      ) : null}

      <form className="composer" onSubmit={handleSubmit}>
        <label className="sr-only" htmlFor="chat-input">
          输入问题
        </label>
        <textarea
          id="chat-input"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          disabled={isSending}
          placeholder="输入一个学习问题..."
          rows={3}
        />
        <button type="submit" disabled={isSending || draft.trim().length === 0}>
          {isSending ? "发送中" : "发送"}
        </button>
      </form>
    </section>
  )
}
