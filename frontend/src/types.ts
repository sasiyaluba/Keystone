export type KeystoneChatResponse = {
  turnId: string
  threadId: string
  tutorAnswer: string
}

export type ChatMessage = {
  id: string
  role: "user" | "tutor"
  content: string
  createdAt: string
  turnId?: string
  threadId?: string
}

export type ConversationTurn = {
  turnId: string
  threadId: string
  question: string
  answer: string
  createdAt: string
}
